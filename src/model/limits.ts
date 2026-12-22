import type { ItemId } from './ItemId';
import { ranks } from './items';

/** Largest editable quantity for one type of good in a single building. */
export const GOODS_LIMIT = 30000;
/** Largest editable number of soldiers of one rank in a single building. */
export const RANK_LIMIT = 9999;

const military = new Set<ItemId>(ranks);
/**
 * Return the editing ceiling. Existing larger values may be preserved verbatim.
 * @param item - Inventory entry to constrain.
 * @returns Maximum user-supplied quantity for this type.
 * @example limitFor('generals') // 9999
 */
export function limitFor(item: ItemId): number {
  return military.has(item) ? RANK_LIMIT : GOODS_LIMIT;
}

/**
 * Find the strictest ceiling for a single operand applied to a whole selection.
 * The caller rejects empty groups before asking for a numeric ceiling.
 * @param items - Distinct or repeated keys in a nonempty selection.
 * @returns The lowest per-field maximum among the selected items.
 * @example groupLimit(['logs', 'officers']) // 9999
 */
export function groupLimit(items: Iterable<ItemId>): number {
  return Math.min(...Array.from(items, limitFor));
}
