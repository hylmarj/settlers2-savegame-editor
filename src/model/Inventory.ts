import type { ItemId } from './ItemId';
import type { ExtraKey } from './StockKey';
/** Original, unsigned quantities for a single storage building. */
export type Inventory = Readonly<Record<ItemId, number> & Partial<Record<ExtraKey, number>>>;
