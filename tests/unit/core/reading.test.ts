import { describe, expect, it } from '@jest/globals';
import { SaveGame } from '../../../src/core/SaveGame';
import { BinaryReader } from '../../../src/core/BinaryReader';
import { RecordTable } from '../../../src/core/RecordTable';
import { createSave, fixtureLayout } from '../../fixtures/createSave';
import { altered, expectSaveError, slot } from './saveAssertions';

const { roadHeader, tables, structures, inventories } = fixtureLayout;
const firstRoad = roadHeader + 8;
const firstHQ = structures + 2 * 28;
const firstEntrance = 18 + 3 * 38 + 2 * 2;
const inventoryHeader = inventories - 34;
const tail = createSave().length;

describe('BinaryReader', () => {
  it('respects a sliced view, odd field addresses and unsigned values', () => {
    const bytes = Uint8Array.of(0, 7, 0x12, 0xff, 0xff, 0xff, 0);
    const reader = new BinaryReader(bytes.subarray(1, 6));
    expect(reader.take(1)).toBe(0);
    expect(reader.byte(0)).toBe(7);
    expect(reader.take(4)).toBe(1);
    expect(reader.word(1)).toBe(0xff12);
    expect(reader.dword(1)).toBe(0xffffff12);
    expect(reader.take(0)).toBe(5);
    expectSaveError(() => reader.take(1), 'truncated');
  });
  it.each([-1, Infinity, Number.NaN, 1.5, 2 ** 32])(
    'rejects invalid extent %s without advancing',
    (n) => {
      const reader = new BinaryReader(new Uint8Array(4));
      expectSaveError(() => reader.take(n), 'truncated');
      expect(reader.take(4)).toBe(0);
    },
  );
  it.each([-1, 0.2, Number.NaN, 1, 2])('rejects word at %s outside the consumed region', (n) => {
    const reader = new BinaryReader(new Uint8Array(16));
    reader.take(2);
    expectSaveError(() => reader.word(n), 'truncated');
  });
  it.each([-1, 1.4, 8, Number.NaN])('prevents out-of-table access with record id %s', (id) => {
    const reader = new BinaryReader(createSave());
    reader.take(inventoryHeader);
    const table = RecordTable.read(reader, 141);
    expectSaveError(() => table.at(id), 'inconsistent');
  });
});

describe('SaveGame.open', () => {
  it('joins sparse inventories with nonconsecutive structures and both map parities', () => {
    const world = SaveGame.open(createSave()).world;
    expect(world).toMatchObject({ width: 96, height: 80, skipped: 0 });
    expect(world.buildings.map((b) => [b.id, b.buildingId, b.type, b.owner, b.x, b.y])).toEqual([
      [0, 2, 'hq', 0, 14, 30],
      [1, 1, 'hq', 1, 71, 25],
      [3, 5, 'warehouse', 0, 31, 25],
      [4, 0, 'warehouse', 0, 11, 52],
      [5, 3, 'harbor', 1, 62, 42],
    ]);
    expect(world.flags).toHaveLength(5);
    expect(world.roads).toHaveLength(3);
    expect(world.roads[0]).toEqual({
      owner: 0,
      points: [
        { x: 14, y: 31, owner: 0 },
        { x: 18, y: 29 },
        { x: 26, y: 27 },
        { x: 32, y: 26, owner: 0 },
      ],
    });
    expect(world.roads[1]?.points).toHaveLength(2);
    expect(world.buildings[0]?.stock).toMatchObject({
      logs: 12,
      boards: 22,
      stones: 34,
      helpers: 31,
      builders: 4,
      geologists: 0,
      privates: 22,
      generals: 0,
      scouts: 2,
      shipwrights: 0,
      packDonkeys: 8,
    });
    expect(new Set(Object.values(world.buildings[3]?.stock ?? {}))).toEqual(new Set([0]));
  });

  it('keeps verified warehouses after the first headquarters is destroyed', () => {
    const data = altered([slot(0, 138), 65535], [inventoryHeader + 16, 4, 4]);
    const world = SaveGame.open(data).world;
    expect(world.buildings.map((b) => b.id)).toEqual([1, 3, 4, 5]);
    expect(world.skipped).toBe(0);
  });

  it('wraps the building northwest of a flag at the map origin', () => {
    const bytes = altered([firstEntrance + 4, 0], [firstEntrance + 6, 0]);
    expect(SaveGame.open(bytes).world.buildings[0]).toMatchObject({ x: 95, y: 79 });
  });

  it('uses the owner of the verified link when both the flag and building change hands', () => {
    const bytes = altered([firstEntrance + 35, 7, 1], [firstHQ + 3, 7, 1]);
    expect(SaveGame.open(bytes).world.buildings[0]?.owner).toBe(7);
  });

  it.each([
    0,
    1,
    17,
    18,
    19,
    53,
    roadHeader - 1,
    roadHeader + 7,
    firstRoad + 20,
    tables + 33,
    tables + 36,
    structures - 3,
    inventories + 4,
    slot(7, 140),
    tail - 82579,
    tail - 1,
  ])('reports truncation at byte %i instead of reading beyond the buffer', (n) => {
    expectSaveError(() => SaveGame.open(createSave().subarray(0, n)), 'truncated');
  });

  it.each([
    ['signature', 0, 0],
    ['width', 2, 0],
    ['height', 4, 0],
    ['flag capacity', 6, 0],
    ['flag marker', 18, 2],
    ['road marker', firstRoad, 42],
    ['record stride', tables + 12, 14],
    ['table marker', tables + 28, 0],
  ] as const)('rejects invalid %s', (_label, offset, value) => {
    expectSaveError(() => SaveGame.open(altered([offset, value])), 'format');
  });

  it.each([
    ['flag occupancy', 12, 4],
    ['road capacity', roadHeader, 6],
    ['road occupancy', roadHeader + 2, 1],
    ['capacity', tables, 0],
    ['allocation ceiling', tables + 4, 0],
    ['occupied count', tables + 16, 2],
    ['payload length', tables + 30, 7],
    ['inventory count', inventoryHeader + 16, 4],
  ] as const)('rejects contradictory %s', (_label, offset, value) => {
    expectSaveError(() => SaveGame.open(altered([offset, value])), 'inconsistent');
  });

  it('refuses integer wraparound in a forged table size', () => {
    const bytes = altered(
      [tables, 0x80000001, 4],
      [tables + 4, 0xffffffff, 4],
      [tables + 30, 0x80000009, 4],
    );
    expectSaveError(() => SaveGame.open(bytes), 'inconsistent');
  });

  it('refuses a storage table beyond the supported game allocation', () => {
    const bytes = altered(
      [inventoryHeader, 201, 4],
      [inventoryHeader + 4, 201, 4],
      [inventoryHeader + 30, 201 * 141, 4],
    );
    expectSaveError(() => SaveGame.open(bytes), 'format');
  });

  it.each([
    ['missing endpoint', firstRoad + 4, 2],
    ['missing destination', firstRoad + 6, 4],
    ['cross-player road', firstRoad + 6, 1],
    ['outside column', firstRoad + 16, 96],
    ['outside row', firstRoad + 18, 80],
  ] as const)(
    'omits a road with %s and keeps all subsequent tables aligned',
    (_label, offset, value) => {
      const world = SaveGame.open(altered([offset, value])).world;
      expect(world.roads).toHaveLength(2);
      expect(world.buildings).toHaveLength(5);
    },
  );

  it('skips an excessively long road without misaligning the next section', () => {
    const original = createSave(),
      size = 200;
    const end = firstRoad + 16 + 2 * 4;
    const bytes = new Uint8Array(original.length + (size - 2) * 4);
    bytes.set(original.subarray(0, end));
    bytes.set(original.subarray(end), firstRoad + 16 + size * 4);
    new DataView(bytes.buffer).setUint16(firstRoad + 14, size, true);
    const world = SaveGame.open(bytes).world;
    expect(world.roads).toHaveLength(2);
    expect(world.buildings).toHaveLength(5);
  });

  it.each([
    ['out-of-range structure', slot(0, 138), 6, 2],
    ['unknown building type', firstHQ, 19, 1],
    ['bad backlink', firstHQ + 16, 3, 2],
    ['missing flag', firstHQ + 1, 2, 2],
    ['different owner', firstHQ + 3, 1, 1],
    ['unavailable owner', firstEntrance + 35, 8, 1],
    ['out-of-range x', firstEntrance + 4, 96, 2],
    ['out-of-range y', firstEntrance + 6, 80, 2],
  ] as const)(
    'isolates a building with %s and prevents edits to it',
    (_label, offset, value, width) => {
      const game = SaveGame.open(altered([offset, value, width]));
      expect(game.world.skipped).toBe(1);
      expect(game.world.buildings.map((b) => b.id)).toEqual([1, 3, 4, 5]);
      expectSaveError(() => game.export([{ id: 0, item: 'logs', value: 1 }]), 'invalidChange');
      expect(game.export([{ id: 3, item: 'logs', value: 234 }])[slot(3)]).toBe(234);
    },
  );

  it('excludes every conflicting building if multiple inventories share an entrance', () => {
    const data = altered([structures + 5 * 28 + 1, 5], [structures + 1, 5]);
    const world = SaveGame.open(data).world;
    expect(world.skipped).toBe(3);
    expect(world.buildings.map((b) => b.id)).toEqual([1, 5]);
  });

  it('ignores a record entirely filled with sentinel stock values', () => {
    const data = createSave();
    data.fill(255, slot(0), slot(0, 122));
    expect(SaveGame.open(data).world.skipped).toBe(1);
  });

  it('reports an empty save when no active records can be trusted', () => {
    const data = createSave();
    data.fill(255, structures, inventories - 34);
    expectSaveError(() => SaveGame.open(data), 'empty');
  });
});
