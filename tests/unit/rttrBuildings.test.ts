import { describe, expect, it } from '@jest/globals';
import { SaveError } from '../../src/core/SaveError';
import { readBuilding } from '../../src/rttr/buildings';
import { probe, verifyRecord, type Layout } from '../fixtures/rttrRecord';

const point = { owner: 2, x: 34, y: 76 };
const id = 122;
const stockKeys = [
  null,
  'boards',
  'privates',
  'corporals',
  'sergeants',
  'officers',
  'generals',
] as const;
const production = ['object', 4, 'event', 'event', 11] as const;
const garrison = [10, 'event', 'event', 'list:12', 'list:57', 'list:12', 'list:10'] as const;
const armorEvents = [7, 'event', 'event', 'list:57'] as const;
const queues = ['list:57', 1, 'list', 'list:57', 'event', 'event', 'event', 'event'] as const;
const one = [0, 0, 0, 1] as const;
const harbor = [15, 'event', 12, 'list:57', one, 4, 'object', one, 4, 'object:10'] as const;

// Group sites by their real input count. Shipyards and temples append a mode.
const productionTypes = [
  { count: 0, types: [14, 17, 18, 19, 20, 22, 35, 37] },
  { count: 1, types: [16, 21, 31, 33, 36] },
  { count: 2, types: [23, 24, 25, 26, 27, 28, 32, 34, 38] },
  { count: 3, types: [10, 11, 12, 13] },
];
const expansionTypes = [
  { count: 1, types: [3, 6, 15] },
  { count: 2, types: [5, 8] },
  { count: 3, types: [7] },
];

/**
 * Combine concrete building types with their class-specific production mode.
 * @param modern - Whether the wine and leather production chains exist.
 * @returns Test cases for every production type, including passive buildings.
 */
function factories(modern: boolean) {
  const groups = modern ? [...productionTypes, ...expansionTypes] : productionTypes;
  return groups.flatMap(({ count, types }) =>
    types.map((type) => ({
      type,
      count,
      kind: type === 36 ? 6 : type === 7 ? 70 : 5,
      tail: type === 7 || type === 36 ? 13 : 12,
    })),
  );
}

/**
 * Assert reference positions and exact lengths through the shared graph probe.
 * @param modern - Whether the record uses the v15 format.
 * @param kind - Concrete class tag of the record.
 * @param type - Building type byte following the road node.
 * @param fields - Class-specific data after the nation and door fields.
 * @returns An editable storage record, or undefined for a non-storage building.
 */
function building(modern: boolean, kind: number, type: number, fields: Layout) {
  return verifyRecord(modern, [[type], 10, ...fields], (g) =>
    readBuilding(g, kind, id, point, stockKeys),
  );
}

/**
 * Encode small independent inventory rows. The leading null entry exercises
 * reserved slots and the two armor arrays each store five consecutive integers.
 * @param modern - Whether the extra ten armored counters are present.
 * @returns Rows containing separate displayed and available balances.
 */
function inventory(modern: boolean) {
  const rows = [
    [255, 0, 0],
    [20, 18, 4],
    [10, 8, 3],
    [10, 8, 2],
    [34, 34, 1],
    [0, 0, 0],
    [6, 4, 0],
  ] as const;
  const bytes: number[] = rows.flatMap(([visible, available, setting]) => [
    0,
    0,
    0,
    visible,
    0,
    0,
    0,
    available,
    setting,
  ]);
  if (modern) {
    for (const n of [5, 7, 0, 0, 4, 4, 4, 0, 0, 4]) bytes.push(0, 0, 0, n);
  }
  return bytes;
}

/**
 * Construct the military base of a garrison or storage building. The five bytes
 * in v9 combine the leaving flag with an obsolete four-byte age field.
 * @param leaving - Byte width of the leaving flag and any compatibility data.
 * @returns Timer, troop and defensive assignment references in wire order.
 */
function defense(leaving: number): Layout {
  return ['list', 'event', leaving, 'list', 'list:10', 'list:9', 'object:11'];
}

describe.each([
  { version: 9, modern: false, leaving: 5, reserveBytes: 40, start: 88 },
  { version: 15, modern: true, leaving: 1, reserveBytes: 60, start: 104 },
])('RttR v$version buildings', ({ modern, leaving, reserveBytes, start }) => {
  const assignments = defense(leaving);
  const warehouse = [...assignments, ...queues, reserveBytes, inventory(modern)] as const;

  it.each(factories(modern))(
    'follows $count supply queues at type $type',
    ({ kind, type, count, tail }) => {
      const orders = Array.from({ length: count }, () => 'list:57' as const);
      expect(building(modern, kind, type, [...production, ...orders, tail])).toBeUndefined();
    },
  );

  it.each([1, 2, 4, 9])('keeps soldiers deployed at type %i out of storage', (type) => {
    const fields = [...assignments, ...garrison, ...(modern ? armorEvents : [])];
    expect(building(modern, 3, type, fields)).toBeUndefined();
  });

  it('keeps the builder and ground leveler of a harbor site separate from storage', () => {
    expect(
      building(modern, 8, 39, ['object:34', 'object:33', 5, 'list:57', 'list:57']),
    ).toBeUndefined();
  });

  it.each([
    { kind: 2, type: 0, name: 'hq', tail: [[1]] },
    { kind: 4, type: 29, name: 'warehouse', tail: [] },
    { kind: 7, type: 39, name: 'harbor', tail: harbor },
  ] as const)(
    'isolates $name stock from reserves, queues and expeditions',
    ({ kind, type, name, tail }) => {
      const result = building(modern, kind, type, [...warehouse, ...tail]);
      expect(result).toMatchObject({
        start,
        building: {
          ...point,
          id,
          buildingId: id,
          type: name,
          stock: { boards: 20, privates: 10, corporals: 10 },
          available: { boards: 18, privates: 8, corporals: 8 },
          minimum: {
            boards: 2,
            privates: modern ? 6 : 2,
            corporals: modern ? 7 : 2,
            generals: modern ? 6 : 2,
          },
        },
      });
      expect(Object.keys(result!.building.stock)).toEqual(stockKeys.slice(1));
    },
  );

  it('rejects a headquarters with an invalid tent flag', () => {
    expect(() => building(modern, 2, 0, [...warehouse, [2]])).toThrow(
      new SaveError('inconsistent'),
    );
  });
});

describe('RttR building validation', () => {
  it.each([
    [8, 30],
    [8, 40],
    [8, 255],
    [3, 17],
    [5, 39],
    [5, 1],
    [6, 7],
    [70, 36],
    [5, 36],
    [2, 29],
    [4, 0],
    [7, 29],
  ])('refuses class %i and type %i before consuming the wrong layout', (kind, type) => {
    const { graph } = probe(true, Uint8Array.of(type));
    expect(() => readBuilding(graph, kind, id, point, stockKeys)).toThrow(
      new SaveError('inconsistent'),
    );
  });

  it.each([3, 5, 6, 7, 8, 15])('rejects a v15 construction site of type %i in v9', (type) => {
    const { graph } = probe(false, Uint8Array.of(type));
    expect(() => readBuilding(graph, 8, id, point, stockKeys)).toThrow(
      new SaveError('inconsistent'),
    );
  });

  it.each([
    ['a reserved row with invalid settings', 8, 5],
    ['too many visible armored privates', 7 * 9 + 3, 11],
    ['too many available armored privates', 7 * 9 + 20 + 3, 9],
  ] as const)('rejects %s', (_name, offset, value) => {
    const rows = inventory(true);
    rows[offset] = value;
    expect(() => building(true, 4, 29, [...defense(1), ...queues, 60, rows])).toThrow(
      new SaveError('inconsistent'),
    );
  });
});
