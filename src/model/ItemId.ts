import type { itemIds } from './items';
/** A locale-independent inventory key. */
export type ItemId = (typeof itemIds)[number];
