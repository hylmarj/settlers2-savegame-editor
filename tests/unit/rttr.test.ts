import { describe, expect, it } from '@jest/globals';
import { openSave } from '../../src/core/openSave';
import { SaveError } from '../../src/core/SaveError';
import { EditSession } from '../../src/domain/EditSession';
import { readSave } from '../../src/files/transfer';
import { editedSavName, savName, selectFiles } from '../../src/files/selection';
import { Container } from '../../src/rttr/Container';
import { Cursor } from '../../src/rttr/Cursor';
import { snapshot } from '../../src/rttr/snapshot';
import { StockPatch } from '../../src/rttr/StockPatch';
import { rttrFixture } from '../fixtures/rttr';
import { createSave } from '../fixtures/createSave';
import { EditorDocument } from '../../src/app/EditorDocument';
import type { Change } from '../../src/model/Change';
import { Graph } from '../../src/rttr/Graph';

const variants = ([9, 14, 15] as const).flatMap((version) =>
  [true, false].map((packed) => ({ version, packed })),
);
const edit: Change = { id: 3, item: 'boards', value: 120 };
describe('Return to the Roots documents', () => {
  it.each(variants)(
    'preserves every unrelated byte of v$version with compression $packed',
    (options) => {
      const { bytes, raw, encode, locations, totals, goods } = rttrFixture(options);
      const source = new Uint8Array(bytes);
      const game = openSave(source);
      source.fill(0);
      expect(game.edition).toBe('rttr');
      expect(game.world.buildings.map((b) => b.type)).toEqual([
        'hq',
        'warehouse',
        'harbor',
        'warehouse',
        'harbor',
        'hq',
      ]);
      expect(game.world.names).toEqual(['Kai', 'Ada', '']);
      expect(game.world.flags).toHaveLength(1);
      expect(game.world.roads).toHaveLength(1);
      const changes: Change[] = [
        edit,
        { id: 5, item: 'boards', value: 10 },
        { id: 2, item: 'generals', value: 22 },
        { id: 6, item: 'builders', value: 40 },
      ];
      const expected = Buffer.from(raw);
      // Hand-calculated offsets, independent of the application catalog and delta logic.
      for (const [id, key, visible, free] of [
        [3, 23, 120, 118],
        [5, 23, 10, 8],
        [2, goods + 25, 22, 22],
        [6, goods + 19, 40, 40],
      ] as const) {
        const start = locations[id]! + key * 9;
        expected.writeUInt32BE(visible, start);
        expected.writeUInt32BE(free, start + 4);
      }
      expected.writeUInt32BE(290, totals[0]! + 23 * 4);
      expected.writeUInt32BE(222, totals[0]! + (goods + 25) * 4);
      expected.writeUInt32BE(240, totals[1]! + (goods + 19) * 4);
      const output = game.export(changes);
      expect(Buffer.from(output).equals(encode(expected))).toBe(true);
      output.fill(0);
      expect(Buffer.from(game.export(changes.reverse())).equals(encode(expected))).toBe(true);
      expect(game.world.buildings[2]?.stock.boards).toBe(20);
    },
  );
  it.each(variants)(
    'updates two headquarters of one human in v$version with compression $packed',
    (options) => {
      const { bytes, raw, locations, totals, encode } = rttrFixture({
        ...options,
        secondHeadquarters: true,
      });
      const game = openSave(bytes);
      const changes: Change[] = [
        { id: 4, item: 'boards', value: 8 },
        { id: 1, item: 'boards', value: 51 },
      ];
      // Keep the two reserved boards in each HQ. One player total receives
      // both deltas (+31 and -12), leaving the computer's HQ untouched.
      const expected = Buffer.from(raw);
      for (const [id, visual, real] of [
        [1, 51, 49],
        [4, 8, 6],
      ] as const) {
        const row = locations[id]! + 23 * 9;
        expected.writeUInt32BE(visual, row);
        expected.writeUInt32BE(real, row + 4);
      }
      expected.writeUInt32BE(219, totals[0]! + 23 * 4);
      const copy = game.export(changes);
      expect(Buffer.from(copy).equals(encode(expected))).toBe(true);
      const reopened = openSave(copy);
      expect(reopened.world.controllers?.slice(0, 2)).toEqual(['human', 'computer']);
      expect(
        reopened.world.buildings
          .filter((b) => b.type === 'hq')
          .map((b) => [b.owner, b.id, b.stock.boards]),
      ).toEqual([
        [0, 1, 51],
        [0, 4, 8],
        [1, 6, 20],
      ]);
      const restored = reopened.export(changes.map((change) => ({ ...change, value: 20 })));
      expect(Buffer.from(restored).equals(bytes)).toBe(true);
    },
  );
  it.each([true, false])('keeps production chains consistent when enabled is %s', (addon) => {
    const game = openSave(rttrFixture({ wine: addon, leather: addon }).bytes);
    const stock = game.world.buildings[0]!.stock;
    expect(Object.keys(stock)).toHaveLength(addon ? 73 : 62);
    const edits: Change[] = [
      { id: 1, item: 'leatherworkers', value: 9 },
      { id: 1, item: 'wine', value: 777 },
    ];
    if (!addon) {
      expect(() => game.export(edits)).toThrow('invalidChange');
      return;
    }
    expect(openSave(game.export(edits)).world.buildings[0]!.stock).toMatchObject({
      leatherworkers: 9,
      wine: 777,
    });
  });
  it('keeps added, protected and restored quantities consistent across undo and batch previews', () => {
    const game = openSave(rttrFixture().bytes);
    const session = new EditSession(game.world.buildings);
    expect(session.apply(3, ['boards', 'generals'], 'set', '1')).toEqual({
      kind: 'minimum',
      item: 'boards',
      minimum: 2,
    });
    session.edit(3, 'privates', '2');
    expect(session.value(3, 'privates')).toBeNull();
    session.undo();
    expect(session.apply(3, ['builders', 'vintners'], 'add', '3')).toBeNull();
    expect(session.changes()).toHaveLength(2);
    session.reset(3);
    expect(session.dirty).toBe(false);
    const old = new EditSession(openSave(createSave()).world.buildings);
    expect(old.value(0, 'helpers')).toBeNull();
    expect(old.apply(0, ['helpers'], 'set', '4')).toBe('invalid');
    expect(() => old.edit(0, 'helpers', '1')).toThrow(RangeError);
  });
  it('preserves six-digit imported stock without raising the editing limit', () => {
    const game = openSave(
      rttrFixture({ mutate: (raw, at) => raw.writeUInt32BE(100000, at[1]!) }).bytes,
    );
    const session = new EditSession(game.world.buildings);
    expect(session.value(1, 'beer')).toBe(100000);
    expect(game.export([{ id: 1, item: 'beer', value: 100000 }, edit])).toEqual(
      game.export([edit]),
    );
  });
  it.each(
    [
      [],
      [edit, edit],
      [{ ...edit, id: 90 }],
      [{ ...edit, value: 20 }],
      [{ ...edit, value: 1 }],
      [{ ...edit, value: 1.5 }],
      [{ ...edit, value: 30001 }],
      [{ ...edit, item: 'privates', value: 2 }],
      [{ ...edit, item: null as never }],
    ].map((changes) => ({ changes: changes as Change[] })),
  )('rejects invalid batches $changes', ({ changes }) => {
    expect(() => openSave(rttrFixture().bytes).export(changes)).toThrow('invalidChange');
  });
  it.each([
    [0, 19],
    [0xffffffff, 21],
  ])('prevents player total %i from wrapping on set to %i', (total, value) => {
    const game = openSave(
      rttrFixture({ mutate: (raw, _at, totals) => raw.writeUInt32BE(total!, totals[0]! + 92) })
        .bytes,
    );
    expect(() => game.export([{ ...edit, value: value! }])).toThrow('invalidChange');
  });
  it('follows production and job references without offering a shipyard or temple for editing', () => {
    const { bytes } = rttrFixture({ industry: true });
    const game = openSave(bytes);
    expect(game.world.roads).toHaveLength(2);
    expect(game.world.roads[1]?.points).toEqual([
      { x: 2, y: 1 },
      { x: 3, y: 2 },
    ]);
    expect(game.world.buildings.map((b) => b.id)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(() => game.export([{ ...edit, id: 9 }])).toThrow('invalidChange');
    expect(openSave(game.export([edit])).world.buildings[2]?.stock.boards).toBe(120);
  });
  it('preserves the player-wide subset of armored soldiers', () => {
    const game = openSave(
      rttrFixture({ mutate: (raw, _at, totals) => raw.writeUInt32BE(200, totals[0]! + 78 * 4) })
        .bytes,
    );
    expect(() => game.export([{ id: 1, item: 'privates', value: 9 }])).toThrow('invalidChange');
    expect(() =>
      game.export([
        { id: 1, item: 'privates', value: 9 },
        { id: 2, item: 'privates', value: 11 },
      ]),
    ).not.toThrow();
  });
  it('allows a net-zero transfer even at the unsigned ceiling', () => {
    const game = openSave(
      rttrFixture({ mutate: (raw, _at, totals) => raw.writeUInt32BE(0xffffffff, totals[0]! + 92) })
        .bytes,
    );
    expect(() =>
      game.export([
        { ...edit, value: 21 },
        { ...edit, id: 1, value: 19 },
      ]),
    ).not.toThrow();
  });
  it('accepts a compact, compressed file through the normal transfer boundary', async () => {
    const { bytes } = rttrFixture();
    const file = new File([new Uint8Array(bytes)], 'Map.SAV');
    expect(Buffer.from(await readSave(file)).equals(bytes)).toBe(true);
    expect(savName('bad\0path.sav')).toBeUndefined();
  });
  it.each([
    ['Island.sav', 'Island-edited.sav'],
    ['Îles.SAV', 'Îles-edited.sav'],
    ['Island-edited.sav', 'Island-edited-edited.sav'],
    ['S900.dat', 'S900-edited.sav'],
    ['../Island.sav', undefined],
  ])('suggests a separate RttR copy only for a valid basename (%s)', (name, expected) => {
    expect(editedSavName(name)).toBe(expected);
  });
  it('keeps DOS and RttR slots together without guessing the wrong target', () => {
    const sav = new File([], 'Island.SAV'),
      dos = new File([], 'TRANS901.DAT');
    expect(selectFiles([dos, sav])).toEqual({ kind: 'choose', files: [sav, dos] });
    const game = openSave(rttrFixture().bytes);
    const doc = EditorDocument.fromGame(game, sav.name);
    expect(doc.edition).toBe('rttr');
    expect(doc.exportName).toBe('Island-edited.sav');
    expect(savName('S900.dat')).toBe('S900.sav');
    expect(savName('../new.sav')).toBeUndefined();
  });
});
describe('Snapshot integrity', () => {
  it.each(['wrong length', 'unauthorized byte', 'changed target'])(
    'refuses a candidate with a %s',
    (mode) => {
      const file = new Container(rttrFixture().bytes);
      const data = snapshot(file);
      const patch = new StockPatch(data, file.raw, [edit]);
      const result = patch.apply();
      const pos = mode === 'changed target' ? data.records.get(3)!.start + 9 * 23 : 0;
      result[pos] = 255;
      expect(() => patch.verify(mode === 'wrong length' ? result.slice(1) : result)).toThrow(
        'verification',
      );
    },
  );
  it.each([6, 7, 24, -8])('rejects a damaged container at byte %i', (index) => {
    const { bytes } = rttrFixture();
    bytes[index < 0 ? bytes.length + index : index] = 255;
    expect(() => openSave(bytes)).toThrow(SaveError);
  });
  it('refuses unrelated envelope magic and unexplained bytes', () => {
    expect(() => new Container(Buffer.alloc(24))).toThrow('format');
    expect(() => openSave(Buffer.concat([rttrFixture().bytes, Buffer.of(1)]))).toThrow(
      'inconsistent',
    );
    expect(() => openSave(rttrFixture({ empty: true }).bytes)).toThrow('empty');
  });
  it.each([0, 7, 11, 15, 31, -1])('refuses malformed snapshot byte %i', (offset) => {
    const { bytes } = rttrFixture({
      mutate: (r) => {
        r[offset < 0 ? r.length + offset : offset] = 255;
      },
    });
    expect(() => openSave(bytes)).toThrow(SaveError);
  });
  it('bounds variable sizes and refuses a truncated word', () => {
    expect(new Cursor(Buffer.of(128, 1, ...Buffer.alloc(126))).count()).toBe(128);
    expect(() => new Cursor(Buffer.alloc(5, 128)).count()).toThrow('inconsistent');
    expect(() => new Cursor(Buffer.of(1)).word()).toThrow('truncated');
  });
  it('rejects reuse of a typed reference with the wrong class', () => {
    const g = new Graph(
      new Cursor(Buffer.from('000000010030000000ffce00000001', 'hex')),
      true,
      [],
      1,
    );
    expect(g.object()).toBe(1);
    expect(() => g.object(57)).toThrow('inconsistent');
  });
});
