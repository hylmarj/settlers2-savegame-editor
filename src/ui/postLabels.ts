import type { MilitaryBuilding } from '../model/MilitaryBuilding';
import type { Dictionary } from '../i18n/Dictionary';
import { canToggleDelivery, coinLimit } from '../domain/postRules';
import { numbers } from '../i18n/numbers';

/** Do not label an unrecognized delivery flag as disabled.
 * @param post - Current garrison revision.
 * @param t - Language used for controls and review.
 * @returns A readable switch state or an explicit unknown label.
 */
export function deliveryLabel(post: MilitaryBuilding, t: Dictionary): string {
  if (post.acceptsCoins === null) return t.posts.unknown;
  return post.acceptsCoins ? t.posts.on : t.posts.off;
}

/**
 * Explain the side effect before a player switches off deliveries. Only
 * requests awaiting dispatch can be cancelled. Loading an exported copy
 * starts a new session, so only the current draft can restore the originals.
 * @param post - Post with its original waiting count and current stock.
 * @param t - Active catalog for the advisory and its numeric placeholders.
 * @returns A contextual message, or undefined for a switch without pending requests.
 */
export function orderHint(post: MilitaryBuilding, t: Dictionary): string | undefined {
  const count = post.waitingCoins;
  if (!post.editableDelivery || !count) return;
  if (!canToggleDelivery(post))
    return numbers(t, t.posts.orderSpace, { limit: coinLimit(post) - count });
  return numbers(t, post.acceptsCoins ? t.posts.cancelOrders : t.posts.restoreOrders, { count });
}

/** Format an observed count independently of whether a limit was established.
 * @param value - Current amount, possibly unknown.
 * @param capacity - Proven upper bound, if available.
 * @returns A count with its verified limit or a question mark for missing data.
 */
export function fraction(value: number | null, capacity: number | null): string {
  return String(value ?? '?') + (capacity === null ? '' : ' / ' + capacity);
}
