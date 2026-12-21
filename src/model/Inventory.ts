import type { ItemId } from './ItemId';
/** Original, unsigned quantities for a single storage building. */
export type Inventory = Readonly<Record<ItemId, number>>;
