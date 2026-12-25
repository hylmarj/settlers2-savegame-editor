import type { workers, extras } from './extra';
import type { ItemId } from './ItemId';
/** Personnel and add-on goods. Each save format exposes a different subset. */
export type ExtraKey = (typeof workers)[number] | (typeof extras)[number];
/** All names supported by the editing domain. Each codec supplies its own subset. */
export type StockKey = ItemId | ExtraKey;
