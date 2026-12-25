import type { StockKey } from '../model/StockKey';
import type { ItemId } from '../model/ItemId';

/**
 * Byte displacements from the start of one 141-byte inventory record.
 * Keys are explicit: sorting the UI or translating a caption must never
 * redefine a save offset. The rank block interrupts the civilian words.
 * Scouts precede shipwrights here, regardless of their display order.
 */
export const stockOffsets = Object.freeze({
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
  helpers: 62,
  woodcutters: 64,
  fishers: 66,
  foresters: 68,
  carpenters: 70,
  stonemasons: 72,
  hunters: 74,
  farmers: 76,
  millers: 78,
  bakers: 80,
  butchers: 82,
  miners: 84,
  brewers: 86,
  pigBreeders: 88,
  donkeyBreeders: 90,
  ironFounders: 92,
  minters: 94,
  metalworkers: 96,
  armorers: 98,
  builders: 100,
  levelers: 102,
  geologists: 104,
  privates: 106,
  corporals: 108,
  sergeants: 110,
  officers: 112,
  generals: 114,
  scouts: 116,
  shipwrights: 118,
  packDonkeys: 120,
} as const satisfies Record<ItemId, number> & Partial<Record<StockKey, number>>);

/** Only fields with a reviewed DOS word can be decoded, changed or verified. */
export type GoldStockKey = keyof typeof stockOffsets;

/** Shared by the DOS reader and the comparison after export. */
export const goldStockKeys = Object.freeze(Object.keys(stockOffsets) as GoldStockKey[]);
