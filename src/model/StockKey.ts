import type { workers, extras } from './extra';
import type { ItemId } from './ItemId';
/** Keys that can occur only in a Return to the Roots inventory. */
export type ExtraKey = (typeof workers)[number] | (typeof extras)[number];
/** All names supported by the editing domain. Each codec supplies its own subset. */
export type StockKey = ItemId | ExtraKey;
