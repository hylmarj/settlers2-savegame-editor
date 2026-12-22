import type { ItemId } from '../model/ItemId';

/**
 * Byte displacements from the start of one 141-byte inventory record.
 * Keys are explicit: sorting the UI or translating a caption must never
 * redefine a save offset. Bytes 62 through 105 hold civilian occupations.
 */
export const stockOffsets: Readonly<Record<ItemId, number>> = Object.freeze({
  logs: 0,
  boards: 2,
  stones: 4,
  pigs: 6,
  grain: 8,
  flour: 10,
  fish: 12,
  ham: 14,
  bread: 16,
  water: 18,
  beer: 20,
  coal: 22,
  ironOre: 24,
  gold: 26,
  iron: 28,
  coins: 30,
  tongs: 32,
  axes: 34,
  saws: 36,
  pickaxes: 38,
  hammers: 40,
  shovels: 42,
  crucibles: 44,
  rods: 46,
  scythes: 48,
  cleavers: 50,
  rollingPins: 52,
  bows: 54,
  swords: 56,
  shields: 58,
  boats: 60,
  privates: 106,
  corporals: 108,
  sergeants: 110,
  officers: 112,
  generals: 114,
});
