import { encodeFixture } from './encodeFixture';

/**
 * Artificial data for tests only. Record numbers deliberately do not line up
 * across tables. The offsets and strides are independent of the production
 * parser, so an accidental change to the format cannot update both at once.
 */
const flags = [
  [11, 53, 0],
  [72, 26, 1],
  null,
  [32, 26, 0],
  null,
  [14, 31, 0],
  [62, 43, 1],
] as const;

const roads = [
  [
    5,
    3,
    [
      [18, 29],
      [26, 27],
    ],
  ],
  null,
  [5, 0, []],
  [1, 6, [[67, 35]]],
] as const;

// Storage index, building index, kind, owner, flag, and five known stock values.
// Keep a gap between the second HQ and the two warehouses to catch early exits.
const storage = [
  [0, 2, 24, 0, 5, 12, 22, 34, 22, 0],
  [1, 1, 24, 1, 1, 36, 48, 18, 12, 2],
  [3, 5, 22, 0, 3, 4, 17, 11, 3, 1],
  [4, 0, 22, 0, 0, 0, 0, 0, 0, 0],
  [5, 3, 23, 1, 6, 2, 8, 1, 6, 4],
] as const;

/**
 * Independent anchors used by mutation tests. The two missing flags and one
 * missing road occupy two bytes each. A full road has a 16-byte header,
 * followed by four bytes per intermediate point.
 */
const roadHeader = 18 + 5 * 38 + 2 * 2;
const tables = roadHeader + 8 + 3 * 16 + 2 + 3 * 4;
const structures = tables + 3 * 34 + 9 + 18 + 12 + 2 + 34;
const inventories = structures + 6 * 28 + 34;

/** Provenance for tests that patch one field or independently compare bytes. */
export const fixtureLayout = { roadHeader, tables, structures, inventories } as const;

/**
 * Construct a valid parser fixture without distributing any saved game data.
 * @returns A fresh byte array with two headquarters, two warehouses, and a harbor.
 * @example const game = SaveGame.open(createSave());
 */
export function createSave(): Uint8Array {
  const data = encodeFixture({ flags, roads, storage, structureCount: 6, inventoryCount: 8 });
  // Leave old data in the gap between the headquarters and the first warehouse.
  data.fill(0xce, inventories + 2 * 141, inventories + 2 * 141 + 138);
  return data;
}
