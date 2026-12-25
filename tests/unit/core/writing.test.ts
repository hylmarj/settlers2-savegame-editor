import { describe, expect, it } from '@jest/globals';
import { SaveGame } from '../../../src/core/SaveGame';
import { PatchPlan } from '../../../src/core/PatchPlan';
import { StorageIndex } from '../../../src/core/StorageIndex';
import { TransportNetwork } from '../../../src/core/TransportNetwork';
import { BinaryReader } from '../../../src/core/BinaryReader';
import type { Change } from '../../../src/model/Change';
import type { ItemId } from '../../../src/model/ItemId';
import { inventoryContract } from '../../fixtures/inventoryContract';
import { createSave, fixtureLayout } from '../../fixtures/createSave';
import { altered, expectBytes, expectSaveError, slot } from './saveAssertions';

// Keep the maximum for each record range independent of the UI and limitFor().
const allItems = inventoryContract.map(([item, offset]) => ({
  item,
  offset,
  value: offset >= 106 && offset <= 114 ? 9999 : 30000,
}));

describe('SaveGame.export', () => {
  it.each([50, 51, 200])(
    'follows a harbor moved to the last of %i allocated slots past a gap',
    (capacity) => {
      const last = capacity - 1;
      const descriptor = fixtureLayout.inventories - 34;
      const harbor = fixtureLayout.structures + 3 * 28;
      const source = altered(
        [descriptor, capacity, 4],
        [descriptor + 4, 200, 4],
        [descriptor + 30, capacity * 141, 4],
        [harbor + 16, last],
      );
      const expanded = new Uint8Array(source.length + (capacity - 8) * 141);
      expanded.set(source.subarray(0, slot(5)));
      expanded.fill(255, slot(5), slot(last));
      expanded.set(source.subarray(slot(5), slot(6)), slot(last));
      expanded.set(source.subarray(slot(8)), slot(capacity));
      const game = SaveGame.open(expanded);
      expect(game.world.buildings.at(-1)).toMatchObject({ id: last, type: 'harbor', owner: 1 });
      const out = game.export([{ id: last, item: 'generals', value: 300 }]);
      const expected = expanded.slice();
      new DataView(expected.buffer).setUint16(slot(last, 114), 300, true);
      expectBytes(out, expected);
    },
  );

  it('updates every editable word across all players in one transaction', () => {
    const game = SaveGame.open(createSave());
    const expected = createSave();
    const view = new DataView(expected.buffer);
    const edits = game.world.buildings.flatMap(({ id }) =>
      allItems.map(({ item, offset }, i) => {
        const value = 250 * (id + 1) + i;
        view.setUint16(slot(id, offset), value, true);
        return { id, item, value };
      }),
    );
    expectBytes(game.export(edits), expected);
  });

  it.each(allItems)(
    'writes $item at byte $offset without changing any other byte',
    ({ item, offset, value }) => {
      const game = SaveGame.open(createSave());
      const copy = game.export([{ id: 3, item, value }]);
      expectBytes(copy, altered([slot(3, offset), value]));
      expect(SaveGame.open(copy).world.buildings.find((b) => b.id === 3)?.stock[item]).toBe(value);
    },
  );

  it.each([0, 1, 255, 256, 999, 1000, 6553, 9999])(
    'writes and reads %i soldiers without wrapping',
    (value) => {
      const copy = SaveGame.open(createSave()).export([{ id: 5, item: 'generals', value }]);
      expectBytes(copy, altered([slot(5, 114), value]));
      expect(SaveGame.open(copy).world.buildings.find((b) => b.id === 5)?.stock.generals).toBe(
        value,
      );
    },
  );

  it('updates all building types atomically and leaves workers and free slots untouched', () => {
    const game = SaveGame.open(createSave());
    const changes: Change[] = [
      { id: 0, item: 'privates', value: 0 },
      { id: 1, item: 'boards', value: 821 },
      { id: 3, item: 'generals', value: 407 },
      { id: 4, item: 'boats', value: 251 },
      { id: 5, item: 'logs', value: 30000 },
    ];
    const expected = altered(
      [slot(0, 106), 0],
      [slot(1, 2), 821],
      [slot(3, 114), 407],
      [slot(4, 60), 251],
      [slot(5), 30000],
    );
    expectBytes(game.export(changes), expected);
    expectBytes(game.export([...changes].reverse()), expected);
  });

  it('preserves pre-existing above-limit quantities while editing another field', () => {
    const bytes = altered([slot(0), 65535], [slot(4, 114), 14000]);
    const changes: Change[] = [
      { id: 0, item: 'logs', value: 65535 },
      { id: 4, item: 'generals', value: 14000 },
      { id: 1, item: 'boards', value: 3 },
    ];
    expectBytes(
      SaveGame.open(bytes).export(changes),
      altered([slot(0), 65535], [slot(4, 114), 14000], [slot(1, 2), 3]),
    );
  });

  it('retains the original snapshot when a caller changes a sliced buffer or earlier export', () => {
    const source = Buffer.from(createSave());
    const larger = Buffer.concat([Buffer.alloc(10), source, Buffer.alloc(9)]);
    const game = SaveGame.open(larger.subarray(10, -9));
    const first = game.export([{ id: 1, item: 'logs', value: 0 }]);
    expectBytes(larger.subarray(10, -9), source);
    larger.fill(0);
    first.fill(0);
    expectBytes(game.export([{ id: 0, item: 'boards', value: 512 }]), altered([slot(0, 2), 512]));
    expect(game.world.buildings[0]?.stock.boards).toBe(22);
  });

  it('preserves uninterpreted data appended to a complete supported save', () => {
    const tail = Buffer.from('opaque bytes');
    const game = SaveGame.open(Buffer.concat([createSave(), tail]));
    const out = game.export([{ id: 0, item: 'logs', value: 123 }]);
    expectBytes(out, Buffer.concat([altered([slot(0), 123]), tail]));
  });

  it('prevents consumer code from mutating verified inventory and map data', () => {
    const world = SaveGame.open(createSave()).world;
    const frozen = [
      world,
      world.buildings,
      world.buildings[0],
      world.buildings[0]?.stock,
      world.flags,
      world.flags[0],
      world.roads,
      world.roads[0],
      world.roads[0]?.points,
      world.roads[0]?.points[1],
    ];
    expect(frozen.every((v) => v !== undefined && Object.isFrozen(v))).toBe(true);
  });

  it.each([
    { id: 0, item: 'logs', value: -1 },
    { id: 1, item: 'stones', value: 30001 },
    { id: 0, item: 'helpers', value: 30001 },
    { id: 4, item: 'packDonkeys', value: -1 },
    { id: 1, item: 'charcoalBurners', value: 1 },
    { id: 3, item: 'wine', value: 1 },
    { id: 0, item: 'boards', value: 0.5 },
    { id: 4, item: 'coins', value: NaN },
    { id: 1, item: 'privates', value: 10000 },
    { id: 5, item: 'generals', value: Infinity },
    { id: 3, item: 'privates', value: 65536 },
    { id: 2, item: 'logs', value: 100 },
    { id: 99, item: 'generals', value: 1 },
    { id: 0.4, item: 'logs', value: 0 },
    { id: -1, item: 'logs', value: 1 },
  ] as const)(
    'rejects invalid $item value $value or unavailable slot $id without committing earlier edits',
    (bad) => {
      const source = createSave(),
        game = SaveGame.open(source);
      expectSaveError(
        () => game.export([{ id: 5, item: 'fish', value: 100 }, bad]),
        'invalidChange',
      );
      expectBytes(source, createSave());
      expectBytes(game.export([{ id: 0, item: 'logs', value: 1 }]), altered([slot(0), 1]));
    },
  );

  it.each(['constructor', 'toString', '__proto__', 'workers', '', undefined, 42])(
    'rejects untyped inventory key %s at the write boundary',
    (key) => {
      const game = SaveGame.open(createSave());
      expectSaveError(
        () => game.export([{ id: 0, item: key as ItemId, value: 99 }]),
        'invalidChange',
      );
    },
  );

  it.each([
    { name: 'empty', edits: [] },
    { name: 'redundant', edits: [{ id: 0, item: 'logs', value: 12 }] },
    {
      name: 'duplicate',
      edits: [
        { id: 0, item: 'logs', value: 100 },
        { id: 0, item: 'logs', value: 0 },
      ],
    },
    {
      name: 'conflicting no-op',
      edits: [
        { id: 0, item: 'logs', value: 12 },
        { id: 0, item: 'logs', value: 99 },
      ],
    },
  ] as const)('rejects an invalid $name batch', ({ edits }) => {
    expectSaveError(() => SaveGame.open(createSave()).export(edits), 'invalidChange');
  });
});

describe('PatchPlan.verify', () => {
  const bytes = createSave();
  const reader = new BinaryReader(bytes);
  const index = StorageIndex.read(reader, TransportNetwork.read(reader));
  const plan = new PatchPlan(index, [{ id: 0, item: 'boards', value: 513 }]);
  const valid = plan.apply(bytes);
  const decoded = SaveGame.open(valid).world;

  it.each([
    { name: 'truncated output', copy: valid.subarray(0, -1) },
    { name: 'modified worker', copy: altered([slot(0, 2), 513], [slot(1, 62), 5]) },
    { name: 'modified opaque tail', copy: altered([slot(0, 2), 513], [valid.length - 2, 0]) },
    { name: 'modified adjacent byte', copy: altered([slot(0, 2), 513], [slot(0, 4), 0, 1]) },
  ])('detects $name even when the reported world matches', ({ copy }) => {
    expectSaveError(() => plan.verify(bytes, copy, decoded), 'verification');
  });
  it.each([
    { name: 'missing building', buildings: decoded.buildings.slice(1) },
    { name: 'reordered entries', buildings: [...decoded.buildings].reverse() },
    { name: 'incorrect owner', buildings: decoded.buildings.map((b) => ({ ...b, owner: 7 })) },
    { name: 'missing edit', buildings: SaveGame.open(bytes).world.buildings },
    {
      name: 'unexpected inventory change',
      buildings: decoded.buildings.map((b) => ({ ...b, stock: { ...b.stock, logs: 95 } })),
    },
  ])('detects $name even when the raw candidate has the correct bytes', ({ buildings }) => {
    expectSaveError(() => plan.verify(bytes, valid, { ...decoded, buildings }), 'verification');
  });
});
