import { describe, expect, it } from '@jest/globals';
import { openSave } from '../../src/core/openSave';
import type { Change } from '../../src/model/Change';
import type { StockKey } from '../../src/model/StockKey';
import { rttrFixture } from '../fixtures/rttr';

// Keep these IDs independent of layout.ts and the display catalogs. The base IDs
// follow GoodTypes.h and JobTypes.h in s25client 0.9.5. Rows 10, 25, 26 and 34
// in the goods table and job 30 have no independently editable inventory.
const goods = {
  beer: 0,
  tongs: 1,
  hammers: 2,
  axes: 3,
  saws: 4,
  pickaxes: 5,
  shovels: 6,
  crucibles: 7,
  rods: 8,
  scythes: 9,
  water: 11,
  cleavers: 12,
  rollingPins: 13,
  bows: 14,
  boats: 15,
  swords: 16,
  iron: 17,
  flour: 18,
  fish: 19,
  bread: 20,
  shields: 21,
  logs: 22,
  boards: 23,
  stones: 24,
  grain: 27,
  coins: 28,
  gold: 29,
  ironOre: 30,
  coal: 31,
  ham: 32,
  pigs: 33,
};
const jobs = {
  helpers: 0,
  woodcutters: 1,
  fishers: 2,
  foresters: 3,
  carpenters: 4,
  stonemasons: 5,
  hunters: 6,
  farmers: 7,
  millers: 8,
  bakers: 9,
  butchers: 10,
  miners: 11,
  brewers: 12,
  pigBreeders: 13,
  donkeyBreeders: 14,
  ironFounders: 15,
  minters: 16,
  metalworkers: 17,
  armorers: 18,
  builders: 19,
  levelers: 20,
  privates: 21,
  corporals: 22,
  sergeants: 23,
  officers: 24,
  generals: 25,
  geologists: 26,
  shipwrights: 27,
  scouts: 28,
  packDonkeys: 29,
  charcoalBurners: 31,
};

// Snapshots 14 and 15 retain every optional row when a production chain is disabled.
// Absolute row numbers include the additional five goods before the first job.
const wineRows = { grapes: 35, wine: 36, winegrowers: 72, vintners: 73, templeServants: 74 };
const leatherRows = {
  skins: 37,
  leather: 38,
  armor: 39,
  skinners: 75,
  tanners: 76,
  leatherworkers: 77,
};
const catalog = { ...goods, ...jobs, ...wineRows, ...leatherRows } satisfies Record<
  StockKey,
  number
>;

const formats = ([9, 14, 15] as const).flatMap((version) =>
  [false, true].map((packed) => ({ version, packed })),
);
const variants = formats.flatMap(({ version, packed }) => {
  const switches = version === 9 ? [false] : [false, true];
  return switches.flatMap((wine) =>
    switches.map((leather) => ({ version, packed, wine, leather })),
  );
});
const armored = ['privates', 'corporals', 'sergeants', 'officers', 'generals'] as const;

/**
 * Construct the expected mapping without importing any production ordering.
 * @param version - Supported snapshot version.
 * @param wine - Whether the first optional chain is enabled.
 * @param leather - Whether the second optional chain is enabled.
 * @returns Active keys mapped to absolute rows in each inventory and owner total.
 */
function inventoryRows(version: 9 | 14 | 15, wine: boolean, leather: boolean) {
  const rows = new Map<StockKey, number>();
  for (const key of Object.keys(catalog) as StockKey[]) {
    if (key in goods) rows.set(key, catalog[key]);
    else if (key in jobs) rows.set(key, (version === 9 ? 35 : 40) + catalog[key]);
    else if (key in wineRows ? wine : leather) rows.set(key, catalog[key]);
  }
  return rows;
}

describe('Return to the Roots inventory row contract', () => {
  it.each(variants)(
    'reads and writes each row independently in v$version with packed=$packed, wine=$wine and leather=$leather',
    ({ version, packed, wine, leather }) => {
      const fixture = rttrFixture({ version, packed, wine, leather });
      const id = 3; // First harbor, owned by player zero.
      const start = fixture.locations[id]!;
      const total = fixture.totals[0]!;
      const rows = inventoryRows(version, wine, leather);
      const initial = Buffer.from(fixture.raw);
      const expected = Buffer.from(fixture.raw);
      const changes: Change[] = [];

      // A distinct value per row exposes a swapped pair even if both the reader
      // and the writer share the same mistake. Reserve two units in every row.
      for (const [item, row] of rows) {
        const offset = start + 9 * row;
        const before = 50 + row;
        const value = 500 + 2 * row;
        initial.writeUInt32BE(before, offset);
        initial.writeUInt32BE(before - 2, offset + 4);
        expected.writeUInt32BE(value, offset);
        expected.writeUInt32BE(value - 2, offset + 4);
        expected.writeUInt32BE(200 + value - before, total + 4 * row);
        changes.push({ id, item, value });
      }

      const game = openSave(fixture.encode(initial));
      const harbor = game.world.buildings.find((building) => building.id === id)!;
      expect(harbor.type).toBe('harbor');
      expect(Object.keys(harbor.stock).sort()).toEqual([...rows.keys()].sort());
      for (const [item, row] of rows) {
        expect(harbor.stock[item]).toBe(50 + row);
        expect(harbor.available?.[item]).toBe(48 + row);
      }
      const actual = Buffer.from(game.export(changes));
      const reference = fixture.encode(expected);
      expect(actual.equals(reference)).toBe(true);
    },
  );

  it.each(formats)(
    'preserves a queued ware, passenger and attacker in harbor v$version with packed=$packed',
    ({ version, packed }) => {
      const { bytes, raw, encode, locations, totals } = rttrFixture({
        version,
        packed,
        harborQueues: true,
      });
      const game = openSave(bytes);
      const expected = Buffer.from(raw);
      const at = locations[3]! + goods.boards * 9;
      expected.writeUInt32BE(33, at);
      expected.writeUInt32BE(31, at + 4);
      expected.writeUInt32BE(213, totals[0]! + goods.boards * 4);
      const actual = Buffer.from(game.export([{ id: 3, item: 'boards', value: 33 }]));
      expect(actual.equals(encode(expected))).toBe(true);
    },
  );

  it.each(armored.map((rank, index) => ({ rank, index })))(
    'respects the separate local and player armor counters for $rank',
    ({ rank, index }) => {
      const { bytes } = rttrFixture({
        packed: false,
        mutate: (raw, at, totals) => {
          const local = at[3]!;
          const row = 40 + jobs[rank];
          raw.writeUInt32BE(10, local + 9 * row);
          raw.writeUInt32BE(10, local + 9 * row + 4);

          // Clear the default armored privates, then give only this rank armor.
          const armor = local + 78 * 9;
          raw.fill(0, armor, armor + 40);
          raw.writeUInt32BE(3, armor + 4 * index);
          raw.writeUInt32BE(3, armor + 20 + 4 * index);
          // Deliberately inconsistent owner data permits a decrease of only five.
          // This exercises the player guard independently of the local minimum.
          raw.writeUInt32BE(195, totals[0]! + 4 * (78 + index));
        },
      });
      const game = openSave(bytes);
      const harbor = game.world.buildings.find((building) => building.id === 3)!;
      expect(harbor.minimum?.[rank]).toBe(3);
      expect(() => game.export([{ id: 3, item: rank, value: 4 }])).toThrow('invalidChange');
      expect(() => game.export([{ id: 3, item: rank, value: 5 }])).not.toThrow();
    },
  );
});
