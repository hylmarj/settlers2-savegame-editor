import { describe, expect, it, jest } from '@jest/globals';
import { demoWorld } from '../../../src/app/Demo';
import { EditorDocument } from '../../../src/app/EditorDocument';
import { SaveGame } from '../../../src/core/SaveGame';
import { EditSession } from '../../../src/domain/EditSession';
import type { PostOperation } from '../../../src/domain/PostOperation';
import { preparePostBatch } from '../../../src/domain/preparePostBatch';
import type { MilitaryBuilding } from '../../../src/model/MilitaryBuilding';
import { RttrSave } from '../../../src/rttr/RttrSave';
import { goldMilitaryFixture } from '../../fixtures/goldMilitary';
import { captureDownloads } from '../app/documentFixtures';
import { militaryFixture } from '../../fixtures/rttrMilitary';

/**
 * Leave different numbers of places for soldiers, coins and armor. A shared
 * capacity calculation would produce a different answer for each operation.
 * @param overrides - Fields for a particular player, post or restriction.
 * @returns A fresh garrison with a sergeant and two privates.
 */
function fortress(overrides: Partial<MilitaryBuilding> = {}): MilitaryBuilding {
  return {
    id: 0,
    type: 'fortress',
    owner: 0,
    x: 8,
    y: 12,
    capacity: 9,
    present: 3,
    reserved: 2,
    ranks: [2, 0, 1, 0, 0],
    coins: 1,
    coinCapacity: 6,
    incomingCoins: 2,
    acceptsCoins: true,
    editableCoins: true,
    editableDelivery: true,
    editableCount: true,
    editableRanks: true,
    armor: 1,
    armorCapacity: 6,
    incomingArmor: 1,
    acceptsArmor: true,
    editableArmor: true,
    editableArmorDelivery: true,
    ...overrides,
  };
}

/**
 * Open the military workspace without depending on the application's sample posts.
 * @param military - Post revisions in file order.
 * @returns An independent document and undo history.
 */
function directory(...military: MilitaryBuilding[]) {
  const doc = EditorDocument.demo({ ...demoWorld(), military });
  doc.showMilitary(true);
  return doc;
}

describe('Military batch commands', () => {
  it.each([
    ['addCoin', {}, { coins: 2 }, 1, 1, 2],
    ['fillCoins', {}, { coins: 4 }, 3, 1, 4],
    ['clearCoins', {}, { coins: 0 }, 1, 1, 0],
    ['enableCoins', { acceptsCoins: false }, { acceptsCoins: true }, 1, false, true],
    ['disableCoins', {}, { acceptsCoins: false }, 1, true, false],
    ['addArmor', {}, { armor: 2 }, 1, 1, 2],
    ['fillArmor', {}, { armor: 5 }, 4, 1, 5],
    ['clearArmor', {}, { armor: 0 }, 1, 1, 0],
    ['enableArmor', { acceptsArmor: false }, { acceptsArmor: true }, 1, false, true],
    ['disableArmor', {}, { acceptsArmor: false }, 1, true, false],
    ['addSoldier', {}, { ranks: [2, 0, 1, 0, 1] }, 1, 3, 4],
    ['fillRanks', {}, { ranks: [2, 0, 1, 0, 4] }, 4, 3, 7],
    ['generals', {}, { ranks: [0, 0, 0, 0, 3] }, 3, 0, 3],
    ['privates', {}, { ranks: [3, 0, 0, 0, 0] }, 1, 2, 3],
    ['oneDefender', {}, { ranks: [0, 0, 1, 0, 0] }, 2, 3, 1],
  ] as const)(
    'previews and applies %s without changing unrelated fields',
    (action, state, target, units, before, after) => {
      const source = fortress(state);
      const doc = directory(source);
      const rank = action === 'addSoldier' || action === 'fillRanks' ? 4 : undefined;
      const plan = doc.previewPosts(0, action, rank);
      expect(plan).toEqual({
        owner: 0,
        operation: action,
        rank,
        rows: [{ id: 0, marker: 1, status: 'changed', before, after }],
        selected: 1,
        changed: 1,
        unchanged: 0,
        restricted: 0,
        reserved: 2,
        units,
      });
      expect(Object.isFrozen(plan)).toBe(true);
      expect(Object.isFrozen(plan.rows)).toBe(true);
      expect(Object.isFrozen(plan.rows[0])).toBe(true);
      expect(doc.session.canUndo).toBe(false);
      expect(doc.applyPosts(plan)).toBe(true);
      expect(doc.session.military.changes).toEqual([{ id: 0, ...target }]);
      expect(doc.applyPosts(plan)).toBe(false);
      doc.undo();
      expect(doc.post).toBe(source);
      expect(doc.session.dirty).toBe(false);
      expect(doc.session.canUndo).toBe(false);
    },
  );

  it.each([
    ['clearCoins', { minimumCoins: 1 }],
    ['clearArmor', { minimumArmor: 1 }],
    ['addCoin', { coins: null }],
    ['fillCoins', { coins: 5 }],
    ['addArmor', { editableArmor: false }],
    ['fillArmor', { incomingArmor: 6 }],
    ['disableArmor', { editableArmorDelivery: false }],
    ['disableCoins', { editableDelivery: false }],
    ['addSoldier', { editableCount: false }],
    ['addSoldier', { ranks: null }],
    ['fillRanks', { reserved: null }],
    ['fillRanks', { rankLimits: [2, 3, 3, 3, 0] }],
    ['fillRanks', { rankLimits: [2, 3, 3, 3, 0], ranks: [1, 0, 1, 0, 1] }],
    ['oneDefender', { armoredRanks: [1, 0, 1, 0, 0] }],
    ['oneDefender', { armoredRanks: [2, 0, 0, 0, 0] }],
    ['generals', { present: null, ranks: null }],
    ['generals', { armoredRanks: [0, 0, 1, 0, 0] }],
    ['generals', { rankLimits: [3, 3, 3, 3, 2] }],
    ['privates', { present: 0, ranks: [0, 0, 0, 0, 0] }],
    ['privates', { editableRanks: false }],
  ] as const)('skips the entire restricted post for %s with %j', (action, state) => {
    const doc = directory(fortress(state));
    const plan = doc.previewPosts(0, action, 4);
    expect(plan).toMatchObject({ selected: 1, changed: 0, unchanged: 0, restricted: 1, units: 0 });
    expect(doc.applyPosts(plan)).toBe(false);
    expect(doc.session.canUndo).toBe(false);
  });

  it.each([undefined, -1, 1.5, 5, NaN])('rejects invalid recruitment rank %s', (rank) => {
    expect(preparePostBatch([fortress()], 0, 'fillRanks', rank).preview.restricted).toBe(1);
  });

  it('leaves the sole equipped resident even when a stronger soldier is present', () => {
    const source = fortress({ armoredRanks: [1, 0, 0, 0, 0] });
    const doc = directory(source);
    const plan = doc.previewPosts(0, 'oneDefender');
    expect(plan).toMatchObject({ changed: 1, restricted: 0, units: 2 });
    expect(doc.applyPosts(plan)).toBe(true);
    expect(doc.post).toMatchObject({
      present: 1,
      ranks: [1, 0, 0, 0, 0],
      armoredRanks: source.armoredRanks,
    });
    doc.undo();
    expect(doc.post).toEqual(source);
  });

  it('distinguishes an exhausted rank quota from a full post and keeps all armored soldiers', () => {
    const post = fortress({ armoredRanks: [2, 0, 1, 0, 0], rankLimits: [5, 5, 5, 5, 2] });
    const full = fortress({ id: 1, present: 7, ranks: [7, 0, 0, 0, 0] });
    const doc = directory(post, full);
    const plan = doc.previewPosts(0, 'fillRanks', 4);
    expect(plan).toMatchObject({ changed: 1, unchanged: 1, restricted: 0, units: 2 });
    doc.applyPosts(plan);
    expect(doc.post).toMatchObject({ ranks: [2, 0, 1, 0, 2], armoredRanks: post.armoredRanks });
    expect(doc.previewPosts(0, 'addSoldier', 4)).toMatchObject({
      changed: 0,
      unchanged: 1,
      restricted: 1,
    });
  });

  it('rejects inherited properties as action names', () => {
    expect(() => preparePostBatch([fortress()], 0, 'constructor' as PostOperation)).toThrow(
      RangeError,
    );
  });

  it('propagates unexpected exceptions instead of reporting protected stock', () => {
    const malformed = {
      ...fortress(),
      /**
       * Simulate a decoder failure while the individual validator reads permissions.
       * @returns No value. The fixture fails before it can grant editing rights.
       * @throws TypeError in place of a valid permission.
       */
      get editableCoins(): boolean {
        throw new TypeError('Decoder fault');
      },
    };
    expect(() => preparePostBatch([malformed], 0, 'addCoin')).toThrow('Decoder fault');
  });
});

describe('Military scope and preview lifetime', () => {
  it('intersects explicit player consent with the current filters', () => {
    const doc = directory(
      fortress(),
      fortress({ id: 1, owner: 1 }),
      fortress({ id: 2, type: 'guardhouse' }),
    );
    doc.filterPosts({ type: 'fortress' });
    expect(doc.previewPosts(undefined as never, 'fillCoins').selected).toBe(0);
    expect(doc.previewPosts(0, 'fillCoins').selected).toBe(1);
    expect(doc.previewPosts('all', 'fillCoins').selected).toBe(2);
    const secondPlayer = doc.previewPosts(1, 'fillCoins');
    expect(secondPlayer.rows).toMatchObject([{ id: 1, marker: 2 }]);
    doc.applyPosts(secondPlayer);
    expect(doc.session.military.changes).toEqual([{ id: 1, coins: 4 }]);
    doc.filterPosts({ owner: 0 });
    expect(doc.previewPosts(1, 'fillCoins').selected).toBe(0);
    expect(doc.previewPosts('all', 'fillCoins').selected).toBe(2);
  });

  it('reports restricted, unchanged and changed posts separately without inventing unknown reservations', () => {
    const doc = directory(
      fortress({ reserved: null, editableCoins: false }),
      fortress({ id: 1, coins: 4 }),
      fortress({ id: 2 }),
    );
    const plan = doc.previewPosts(0, 'fillCoins');
    expect(plan).toMatchObject({
      selected: 3,
      rows: [
        { id: 0, marker: 1, status: 'restricted' },
        { id: 1, marker: 2, status: 'unchanged', before: 4, after: 4 },
        { id: 2, marker: 3, status: 'changed', before: 1, after: 4 },
      ],
      changed: 1,
      unchanged: 1,
      restricted: 1,
      reserved: null,
      units: 3,
    });
    doc.applyPosts(plan);
    expect(doc.session.military.changes).toEqual([{ id: 2, coins: 4 }]);
  });

  it('does not execute a copied summary or one issued by another document', () => {
    const doc = directory(fortress());
    const plan = doc.previewPosts(0, 'fillCoins');
    expect(doc.applyPosts({ ...plan })).toBe(false);
    expect(directory(fortress()).applyPosts(plan)).toBe(false);
    expect(doc.session.canUndo).toBe(false);
    doc.showMilitary(false);
    expect(doc.previewPosts('all', 'fillCoins').selected).toBe(0);
  });

  it.each([
    ['changing the query', (doc: EditorDocument) => doc.filterPosts({})],
    ['leaving the map', (doc: EditorDocument) => doc.showMilitary(false)],
    ['opening a hidden post', (doc: EditorDocument) => doc.choosePost(1)],
    ['selecting storage', (doc: EditorDocument) => doc.choose(doc.selected.id)],
    ['editing a quantity', (doc: EditorDocument) => doc.editPost({ coins: 2 })],
  ] as const)('invalidates an old preview after %s', (_, modify) => {
    const doc = directory(fortress(), fortress({ id: 1, owner: 1 }));
    doc.filterPosts({ owner: 0 });
    const plan = doc.previewPosts(0, 'fillCoins');
    modify(doc);
    expect(doc.applyPosts(plan)).toBe(false);
  });

  it('freezes membership before any post leaves the query and undoes 120 edits together', () => {
    const posts = Array.from({ length: 120 }, (_, id) => fortress({ id, coins: 0 }));
    const doc = directory(...posts);
    doc.edit('boards', '67');
    doc.filterPosts({ empty: true });
    const onChange = jest.fn();
    doc.subscribe(onChange);
    const plan = doc.previewPosts(0, 'fillCoins');
    expect(plan).toMatchObject({ selected: 120, changed: 120, units: 480, reserved: 240 });
    expect(onChange).not.toHaveBeenCalled();
    doc.applyPosts(plan);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(doc.visiblePosts).toEqual([]);
    expect(doc.session.military.changes).toHaveLength(120);
    doc.undo();
    expect(doc.visiblePosts).toEqual(posts);
    expect(doc.session.text(doc.selected.id, 'boards')).toBe('67');
    doc.undo();
    expect(doc.session.dirty).toBe(false);
  });
});

describe('Atomic military history', () => {
  it.each([
    ['duplicate address', { id: 0, coins: 4 }],
    ['unrecognized address', { id: 2, coins: 4 }],
    ['order conflict', { id: 1, coins: 5 }],
  ])('rolls back a batch on %s and preserves pending typing', (_, invalid) => {
    const postings = [fortress(), fortress({ id: 1 })];
    const session = new EditSession(demoWorld().buildings, postings);
    session.edit(0, 'boards', '9');
    const before = session.fingerprint();
    expect(() => session.updatePosts([{ id: 0, coins: 3 }, invalid])).toThrow(RangeError);
    expect(session.fingerprint()).toBe(before);
    expect(session.military.get(0)).toBe(postings[0]);
    session.edit(0, 'boards', '99');
    expect(session.undo()).toBe(0);
    expect(session.dirty).toBe(false);
  });

  it('restores previous military revisions including the export fingerprint', () => {
    const session = new EditSession(demoWorld().buildings, [fortress(), fortress({ id: 1 })]);
    session.updatePosts([{ id: 0, coins: 1 }]);
    expect(session.canUndo).toBe(false);
    session.updatePost(0, { coins: 3 });
    const before = session.fingerprint();
    session.updatePosts([
      { id: 0, coins: 1 },
      { id: 1, armor: 5 },
    ]);
    expect(session.fingerprint()).not.toBe(before);
    expect(session.military.changes).toEqual([{ id: 1, armor: 5 }]);
    expect(session.undo()).toEqual({ post: 0 });
    expect(session.fingerprint()).toBe(before);
  });

  it('reserves space for Gold orders when attempting to resume deliveries', () => {
    const doc = directory(fortress({ waitingCoins: 2 }));
    doc.applyPosts(doc.previewPosts(0, 'disableCoins'));
    doc.applyPosts(doc.previewPosts(0, 'fillCoins'));
    expect(doc.post).toMatchObject({ coins: 6, acceptsCoins: false, incomingCoins: 0 });
    expect(doc.previewPosts(0, 'enableCoins').restricted).toBe(1);
    doc.undo();
    doc.applyPosts(doc.previewPosts(0, 'enableCoins'));
    expect(doc.session.dirty).toBe(false);
  });
});

describe('Military batch exports', () => {
  it.each(['Gold', 'RttR'] as const)(
    'reopens a single %s download with warehouse edits, extra defenders and coins for both players',
    (edition) => {
      const gold = edition === 'Gold';
      const game = gold
        ? SaveGame.open(goldMilitaryFixture().bytes)
        : new RttrSave(militaryFixture().bytes);
      const doc = EditorDocument.fromGame(game, gold ? 'TRANS900.DAT' : 'Test.sav');
      const send = captureDownloads();
      doc.edit('boards', '145');
      doc.showMilitary(true);
      for (const action of ['fillRanks', 'fillCoins'] as const) {
        const plan = doc.previewPosts('all', action, 4);
        expect(plan.selected).toBe(4);
        expect(plan.changed).toBeGreaterThan(0);
        expect(doc.applyPosts(plan)).toBe(true);
      }
      doc.agreed = true;
      doc.prepareDownload();
      expect(doc.prepared).toBe(true);
      expect(send).toHaveBeenCalledTimes(1);
      const output = send.mock.calls[0]![0];
      const reopened = gold ? SaveGame.open(output) : new RttrSave(output);
      expect(reopened.world.buildings.find((b) => b.id === doc.selected.id)!.stock.boards).toBe(
        145,
      );
      const posts = reopened.world.military!;
      expect(posts).toHaveLength(4);
      for (const {
        id,
        owner,
        ranks,
        coins,
        present,
        reserved,
        capacity,
        incomingCoins,
        coinCapacity,
      } of posts) {
        expect(doc.session.military.get(id)).toMatchObject({
          owner,
          ranks,
          coins,
          present,
          reserved,
        });
        expect(present! + reserved!).toBe(capacity);
        expect(coins! + incomingCoins!).toBe(coinCapacity);
      }
    },
  );

  it.each([14, 15] as const)(
    'combines armor, orders and available beds across both players in v%i',
    (version) => {
      const game = new RttrSave(militaryFixture({ version, packed: true }).bytes);
      const doc = EditorDocument.fromGame(game, 'Game.sav');
      doc.showMilitary(true);
      for (const action of ['fillArmor', 'enableArmor', 'fillRanks'] as const) {
        const plan = doc.previewPosts('all', action, 4);
        expect(plan.restricted).toBe(0);
        doc.applyPosts(plan);
      }
      const reopened = new RttrSave(game.export([], doc.session.military.changes));
      expect(
        reopened.world.military!.map(({ armor, acceptsArmor, present }) => [
          armor,
          acceptsArmor,
          present,
        ]),
      ).toEqual([
        [1, true, 2],
        [2, true, 3],
        [4, true, 6],
        [6, true, 9],
      ]);
    },
  );

  it.each([{ version: 9 }, { version: 15, leather: false }] as const)(
    'protects RttR files without leather in v$version',
    (options) => {
      const game = new RttrSave(militaryFixture(options).bytes);
      const doc = EditorDocument.fromGame(game, 'Game.sav');
      doc.showMilitary(true);
      for (const action of ['fillArmor', 'enableArmor', 'disableArmor'] as const) {
        const plan = doc.previewPosts('all', action);
        expect(plan.restricted).toBe(4);
        expect(doc.applyPosts(plan)).toBe(false);
      }
    },
  );

  it('prevents a combined military credit from overflowing the Gold player total', () => {
    const { bytes } = goldMilitaryFixture();
    // Two posts need two and three coins. Both would fit as separate edits.
    new DataView(bytes.buffer).setUint16(bytes.length - 82578 + 226, 65532, true);
    const game = SaveGame.open(bytes);
    const { changes } = preparePostBatch(game.world.military!, 0, 'fillCoins');
    expect(changes).toHaveLength(2);
    for (const change of changes) expect(() => game.export([], [change])).not.toThrow();
    expect(() => game.export([], changes)).toThrow('invalidChange');
  });

  it('rejects a second RttR soldier when only one object ID remains', () => {
    const { raw, encode } = militaryFixture();
    raw.writeUInt32BE(0xfffffffe, 26);
    const game = new RttrSave(encode(raw));
    const { changes } = preparePostBatch(game.world.military!, 0, 'addSoldier', 0);
    expect(changes).toHaveLength(2);
    expect(() => game.export([], changes)).toThrow('invalidChange');
    expect(game.world.military!.map((post) => post.present)).toEqual([1, 1, 1, 1]);
  });
});
