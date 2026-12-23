import type { StockKey } from './StockKey';
import { ranks } from './items';

import { GOODS_LIMIT, RANK_LIMIT } from './quantityLimits';
export { GOODS_LIMIT, RANK_LIMIT };

const military = new Set<StockKey>(ranks);
/**
 * Return the editing ceiling. Existing larger values may be preserved verbatim.
 * @param item - Inventory entry to constrain.
 * @returns Maximum user-supplied quantity for this type.
 * @example limitFor('generals') // 9999
 */
export function limitFor(item: StockKey): number {
  return military.has(item) ? RANK_LIMIT : GOODS_LIMIT;
}

/**
 * Find the strictest ceiling for a single operand applied to a whole selection.
 * The caller rejects empty groups before asking for a numeric ceiling.
 * @param items - Distinct or repeated keys in a nonempty selection.
 * @returns The lowest per-field maximum among the selected items.
 * @example groupLimit(['logs', 'officers']) // 9999
 */
export function groupLimit(items: Iterable<StockKey>): number {
  return Math.min(...Array.from(items, limitFor));
}
