import type { PostType } from '../model/MilitaryBuilding';
import type { StockKey } from '../model/StockKey';
import type { Container } from './Container';

// These indices come from GoodType and Job in the engine. A key is shared
// with the UI, but its position in menus or translations has no wire meaning.
// WaterEmpty (10) and the alternate shields (25, 26, 34) remain protected.
const goods = {
  0: 'beer',
  1: 'tongs',
  2: 'hammers',
  3: 'axes',
  4: 'saws',
  5: 'pickaxes',
  6: 'shovels',
  7: 'crucibles',
  8: 'rods',
  9: 'scythes',
  11: 'water',
  12: 'cleavers',
  13: 'rollingPins',
  14: 'bows',
  15: 'boats',
  16: 'swords',
  17: 'iron',
  18: 'flour',
  19: 'fish',
  20: 'bread',
  21: 'shields',
  22: 'logs',
  23: 'boards',
  24: 'stones',
  27: 'grain',
  28: 'coins',
  29: 'gold',
  30: 'ironOre',
  31: 'coal',
  32: 'ham', // Meat in RttR.
  33: 'pigs', // Ham in RttR.
} as const satisfies Record<number, StockKey>;

// Job indices restart at zero after the full goods table, including hidden rows.
// BoatCarrier (30) is represented by a helper and a boat in warehouse stock.
const jobs = {
  0: 'helpers',
  1: 'woodcutters',
  2: 'fishers',
  3: 'foresters',
  4: 'carpenters',
  5: 'stonemasons',
  6: 'hunters',
  7: 'farmers',
  8: 'millers',
  9: 'bakers',
  10: 'butchers',
  11: 'miners',
  12: 'brewers',
  13: 'pigBreeders',
  14: 'donkeyBreeders',
  15: 'ironFounders',
  16: 'minters',
  17: 'metalworkers',
  18: 'armorers',
  19: 'builders',
  20: 'levelers',
  21: 'privates',
  22: 'corporals',
  23: 'sergeants',
  24: 'officers',
  25: 'generals',
  26: 'geologists',
  27: 'shipwrights',
  28: 'scouts',
  29: 'packDonkeys',
  31: 'charcoalBurners',
} as const satisfies Record<number, StockKey>;

/** Wire-specific capacity limits for one kind of finished military building. */
export type PostLayout = Readonly<{
  /** Shared building label used by the map, roster and filters. */
  type: PostType;
  /** Expected zero-based size written independently of the type code. */
  size: number;
  /** Upper bound on residents plus the places occupied by assignments. */
  capacity: number;
  /** Space shared by stored coins and shipments already ordered. */
  coinCapacity: number;
  /** Leather Economy storage only. Equipped pieces do not use these slots. */
  armorCapacity: number;
}>;

/** Military buildings use a sparse type code and a second, dense size field.
 * Both are independent of the order in which the UI displays these buildings.
 */
export const postTypes: ReadonlyMap<number, PostLayout> = new Map<number, PostLayout>([
  [1, { type: 'barracks', size: 0, capacity: 2, coinCapacity: 1, armorCapacity: 1 }],
  [2, { type: 'guardhouse', size: 1, capacity: 3, coinCapacity: 2, armorCapacity: 2 }],
  [4, { type: 'watchtower', size: 2, capacity: 6, coinCapacity: 4, armorCapacity: 4 }],
  [9, { type: 'fortress', size: 3, capacity: 9, coinCapacity: 6, armorCapacity: 6 }],
]);

/** The object ID, job, home reference, hit points and safety word are present in
 * both generations. The supported modern layouts include an armor byte.
 * @param modern - Whether the snapshot uses the version 14 or 15 figure layout.
 * @returns Wire size of one idle resident with no nested events or objects.
 */
export function passiveBytes(modern: boolean) {
  return modern ? 48 : 47;
}

/** Armored subsets and military rosters both index jobs 21 to 25 in this order. */
export const soldierRanks = Object.freeze([jobs[21], jobs[22], jobs[23], jobs[24], jobs[25]]);

const wine = {
  goods: { 35: 'grapes', 36: 'wine' },
  jobs: { 32: 'winegrowers', 33: 'vintners', 34: 'templeServants' },
} as const satisfies Record<'goods' | 'jobs', Record<number, StockKey>>;
const leather = {
  goods: { 37: 'skins', 38: 'leather', 39: 'armor' },
  jobs: { 35: 'skinners', 36: 'tanners', 37: 'leatherworkers' },
} as const satisfies Record<'goods' | 'jobs', Record<number, StockKey>>;

/** Build a positional key table. Disabled fields still occupy space on disk.
 * @param modern - Whether the snapshot contains wine and leather records.
 * @param options - Production chains enabled for this particular match.
 * @returns One entry per serialized inventory row, null for protected rows.
 */
export function layout(
  modern: boolean,
  options: Container['options'],
): readonly (StockKey | null)[] {
  const goodsRows = Array<StockKey | null>(modern ? 40 : 35).fill(null);
  const jobRows = Array<StockKey | null>(modern ? 38 : 32).fill(null);
  Object.assign(goodsRows, goods);
  Object.assign(jobRows, jobs);
  if (modern && options.wine) {
    Object.assign(goodsRows, wine.goods);
    Object.assign(jobRows, wine.jobs);
  }
  if (modern && options.leather) {
    Object.assign(goodsRows, leather.goods);
    Object.assign(jobRows, leather.jobs);
  }
  return [...goodsRows, ...jobRows];
}
