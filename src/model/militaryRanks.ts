import type { ItemId } from './ItemId';

/**
 * Garrison index 0 is the lowest rank and 4 the highest. Both readers return
 * this order even if the storage screen groups its inventory differently.
 * The review and the roster must use the same mapping in both directions.
 */
export const militaryRanks = Object.freeze([
  'privates',
  'corporals',
  'sergeants',
  'officers',
  'generals',
] as const satisfies readonly ItemId[]);
