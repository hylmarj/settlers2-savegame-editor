import { describe, expect, it } from '@jest/globals';
import { demoWorld } from '../../../src/app/Demo';
import { EditorDocument } from '../../../src/app/EditorDocument';
import { matchesPost } from '../../../src/app/PostFilters';
import { armyRows } from '../../../src/app/armyRows';
import { EditSession } from '../../../src/domain/EditSession';
import { PostLedger } from '../../../src/domain/PostLedger';
import {
  vacancies,
  armorLimit,
  coinLimit,
  canToggleDelivery,
  revisePost,
} from '../../../src/domain/postRules';
import type { MilitaryBuilding } from '../../../src/model/MilitaryBuilding';
import type { MilitaryChange } from '../../../src/model/MilitaryChange';

/** Keep a guardhouse id equal to an inventory id to expose accidental joins.
 * @param overrides - Conditions supplied by the decoder for one test.
 * @returns A fresh garrison with one free place and one incoming coin.
 */
function guardhouse(overrides: Partial<MilitaryBuilding> = {}): MilitaryBuilding {
  return {
    id: 0,
    type: 'guardhouse',
    owner: 0,
    x: 20,
    y: 25,
    capacity: 3,
    present: 1,
    reserved: 1,
    ranks: [1, 0, 0, 0, 0],
    coins: 0,
    incomingCoins: 1,
    coinCapacity: 2,
    acceptsCoins: true,
    editableCoins: true,
    editableRanks: true,
    editableDelivery: true,
    editableCount: true,
    ...overrides,
  };
}

describe('Coin delivery filter', () => {
  it.each([
    [false, true, true],
    [false, false, true],
    [true, true, false],
    [true, false, false],
    [null, true, false],
    [null, false, false],
  ] as const)(
    'matches a post with coin deliveries %s and armor deliveries %s only when coins are disabled',
    (acceptsCoins, acceptsArmor, expected) => {
      const post = guardhouse({ acceptsCoins, acceptsArmor });
      expect(matchesPost(post, false, { blocked: true })).toBe(expected);
    },
  );
});

describe('Military capacity', () => {
  it.each([
    [{}, 0],
    [{ armorCapacity: 4 }, 0],
    [{ armorCapacity: 4, incomingArmor: 1 }, 3],
    [{ armorCapacity: 4, incomingArmor: 5 }, 0],
  ] as const)('reserves armor shelves for verified orders in %j', (post, expected) => {
    expect(armorLimit(guardhouse(post))).toBe(expected);
  });
  it.each([
    ['protected coins', { editableCoins: false }, { coins: 1 }],
    ['fractional coins', {}, { coins: 0.1 }],
    ['negative coins', {}, { coins: -1 }],
    ['an active promotion', { minimumCoins: 1 }, { coins: 0 }],
    ['an ordered coin', {}, { coins: 2 }],
    ['a protected policy', { editableDelivery: false }, { acceptsCoins: false }],
    ['a numeric policy', {}, { acceptsCoins: 1 }],
    ['a protected soldier', { editableRanks: false }, { ranks: [0, 1, 0, 0, 0] }],
    ['unknown claims', { reserved: null }, { ranks: [1, 1, 0, 0, 0] }],
    ['a missing rank', {}, { ranks: [1, 0, 0, 0] }],
    ['a sparse list', {}, { ranks: new Array<number>(5) }],
    ['a negative rank', {}, { ranks: [2, -1, 0, 0, 0] }],
    ['a fractional soldier', {}, { ranks: [1, 0.5, 0, 0, 0] }],
    ['a forbidden rank', { rankLimits: [2, 1, 1, 1, 0] }, { ranks: [1, 0, 0, 0, 1] }],
    ['the last soldier', {}, { ranks: [0, 0, 0, 0, 0] }],
    ['a pending reinforcement', {}, { ranks: [1, 1, 1, 0, 0] }],
    ['a size change in a fixed garrison', { editableCount: false }, { ranks: [1, 1, 0, 0, 0] }],
  ] as const)('rejects %s without retaining part of the command', (_, overrides, target) => {
    const post = guardhouse(overrides);
    const session = new EditSession(demoWorld().buildings, [post]);
    expect(() =>
      session.updatePost(0, { coins: 1, ...target } as Omit<MilitaryChange, 'id'>),
    ).toThrow(RangeError);
    expect(session.military.get(0)).toBe(post);
    expect(session.canUndo).toBe(false);
  });
  it('allows a rank change when a post cannot change size', () => {
    const before = guardhouse({ editableCount: false });
    const ranks = [0, 0, 0, 1, 0];
    const result = revisePost(before, { id: 0, ranks });
    ranks.pop();
    expect(result.ranks).toEqual([0, 0, 0, 1, 0]);
    expect(result.present).toBe(1);
  });
  it('keeps unknown counts out of numeric filters', () => {
    const post = guardhouse({
      present: null,
      reserved: null,
      coins: null,
      acceptsCoins: null,
      coinCapacity: null,
    });
    expect(vacancies(post)).toBeNull();
    expect(vacancies(guardhouse({ reserved: null }))).toBeNull();
    expect(coinLimit(post)).toBe(0);
    expect(coinLimit(guardhouse({ incomingCoins: null }))).toBe(0);
    for (const query of [{ vacant: true }, { empty: true }, { blocked: true }])
      expect(matchesPost(post, false, query)).toBe(false);
  });
  it('subtracts ongoing missions and coin orders without reporting negative free slots', () => {
    const post = guardhouse({ present: 5, capacity: 9, reserved: 3 });
    expect(vacancies(post)).toBe(1);
    expect(coinLimit(post)).toBe(1);
    expect(vacancies(guardhouse({ reserved: 4 }))).toBe(0);
    expect(coinLimit(guardhouse({ incomingCoins: 4 }))).toBe(0);
  });
});

describe('Orders in a Gold garrison', () => {
  const post = guardhouse({ waitingCoins: 1, incomingCoins: 2 });
  const stop = { id: 0, acceptsCoins: false };
  const enable = { id: 0, acceptsCoins: true };

  it('cancels a waiting request once and keeps the coin on its way', () => {
    const after = revisePost(post, stop);
    expect(canToggleDelivery(post)).toBe(true);
    expect(after.incomingCoins).toBe(1);
    expect(revisePost(after, stop)).toEqual(after);
    expect(revisePost(after, enable)).toEqual(post);
    expect(post.incomingCoins).toBe(2);
  });

  it('validates space after applying the delivery policy to a combined command', () => {
    const filled = revisePost(post, { ...stop, coins: 1 });
    expect(coinLimit(filled)).toBe(1);
    expect(canToggleDelivery(filled)).toBe(false);
    expect(() => revisePost(filled, enable)).toThrow(RangeError);
    expect(revisePost(filled, { ...enable, coins: 0 })).toEqual(post);
    expect(() => revisePost(post, { ...stop, coins: 2 })).toThrow(RangeError);
  });

  it.each([
    ['a missing order count', { incomingCoins: null }],
    ['an unknown coin balance', { coins: null }],
    ['more waiting orders than outstanding orders', { waitingCoins: 3 }],
  ] as const)('rejects cancellation with %s', (_, overrides) => {
    expect(() => revisePost({ ...post, ...overrides }, stop)).toThrow(RangeError);
  });

  it('disables the switch when its state is protected or stock cannot be read', () => {
    expect(canToggleDelivery(guardhouse({ editableDelivery: false }))).toBe(false);
    expect(canToggleDelivery(guardhouse({ coins: null }))).toBe(false);
    expect(canToggleDelivery(guardhouse({ acceptsCoins: false }))).toBe(true);
  });

  it('restores orders and the original export fingerprint across a failed action and two undos', () => {
    const session = new EditSession(demoWorld().buildings, [post]);
    const initial = session.fingerprint();
    session.updatePost(0, { acceptsCoins: false });
    session.updatePost(0, { coins: 1 });
    expect(session.military.changes).toEqual([{ ...stop, coins: 1 }]);
    expect(() => session.updatePost(0, { acceptsCoins: true })).toThrow(RangeError);
    expect(session.undo()).toEqual({ post: 0 });
    expect(canToggleDelivery(session.military.get(0))).toBe(true);
    expect(session.undo()).toEqual({ post: 0 });
    expect(session.military.get(0)).toBe(post);
    expect(session.fingerprint()).toEqual(initial);
    expect(session.military.changes).toEqual([]);
  });
});

describe('Military and warehouse history', () => {
  const first = guardhouse();
  const second = guardhouse({ id: 3, x: 7 });
  const world = { ...demoWorld(), military: [first, second] };
  it('selects the sole human garrison even when the last human warehouse was lost', () => {
    const post = guardhouse({ owner: 1, id: 4 });
    const doc = EditorDocument.fromGame(
      {
        world: {
          ...world,
          controllers: ['computer', 'human'],
          buildings: [world.buildings[0]!],
          military: [first, post],
        },
        edition: 'rttr',
        export: () => new Uint8Array(),
      },
      'LastStand.sav',
    );
    expect(doc.selected.owner).toBe(0);
    doc.showMilitary(true);
    expect(doc.post).toBe(post);
  });
  it('rejects duplicate or unknown military addresses', () => {
    expect(() => new PostLedger([first, first])).toThrow(RangeError);
    const doc = EditorDocument.demo(world);
    expect(() => doc.choosePost(9)).toThrow(RangeError);
    expect(doc.militaryMode).toBe(false);
  });
  it('remembers the last post and changes mode when an undo crosses address spaces', () => {
    const doc = EditorDocument.demo(world);
    doc.editPost({ coins: 1 });
    expect(doc.session.canUndo).toBe(false);
    doc.edit('boards', '80');
    doc.showMilitary(true);
    doc.editPost({ coins: 1 });
    doc.editPost({ coins: 1 });
    doc.showMilitary(false);
    doc.undo();
    expect(doc.militaryMode).toBe(true);
    expect(doc.post).toBe(first);
    expect(doc.session.entries).toHaveLength(1);
    doc.undo();
    expect(doc.militaryMode).toBe(false);
    expect(doc.selected.id).toBe(0);
    expect(doc.session.dirty).toBe(false);
  });
  it('restores a combined edit as one undo step and preserves its order-independent fingerprint', () => {
    const a = new EditSession(world.buildings, world.military);
    const b = new EditSession(world.buildings, world.military);
    const target = { coins: 1, acceptsCoins: false, ranks: [0, 0, 1, 0, 0] };
    for (const id of [3, 0]) a.updatePost(id, target);
    for (const id of [0, 3]) b.updatePost(id, target);
    expect(a.military.changes).toEqual([
      { id: 0, ...target },
      { id: 3, ...target },
    ]);
    expect(a.military.changes).toBe(a.military.changes);
    expect(a.fingerprint()).toEqual(b.fingerprint());
    a.updatePost(0);
    expect(a.fingerprint()).not.toEqual(b.fingerprint());
    expect(a.undo()).toEqual({ post: 0 });
    expect(a.fingerprint()).toEqual(b.fingerprint());
  });
  it('keeps the active post visible in detail until the user applies another filter', () => {
    const doc = EditorDocument.demo(world);
    doc.showMilitary(true);
    doc.filterPosts({ empty: true });
    doc.editPost({ coins: 1 });
    expect(doc.visiblePosts).toEqual([second]);
    expect(doc.post?.coins).toBe(1);
    doc.filterPosts({ blocked: true });
    expect(doc.post).toBeUndefined();
    doc.editPost({ coins: 1 });
    doc.reset();
    expect(doc.session.military.changes).toHaveLength(1);
    doc.choosePost(0);
    expect(doc.postFilters).toEqual({});
    doc.filterPosts({ edited: true });
    expect(doc.visiblePosts).toEqual([doc.post]);
    doc.reset();
    expect(doc.post).toBe(first);
    doc.undo();
    expect(doc.post?.coins).toBe(1);
  });
  it('nets army growth across two posts and storage without charging a promotion', () => {
    const doc = EditorDocument.demo(world);
    for (const id of [0, 3]) {
      doc.choosePost(id);
      doc.editPost({ ranks: [0, 0, 0, 1, 1] });
    }
    expect(armyRows(doc, new Set([0]))).toEqual([{ owner: 0, delta: 2, warn: false }]);
    doc.showMilitary(false);
    doc.edit('privates', String(doc.selected.stock.privates - 2));
    expect(armyRows(doc, new Set([0]))).toEqual([]);
  });
});
