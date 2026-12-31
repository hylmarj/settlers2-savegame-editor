import type { Dictionary } from '../i18n/Dictionary';
import type { StockKey } from '../model/StockKey';
import { ranks } from '../model/items';
import { groups } from '../model/groups';
import { extras, workers } from '../model/extra';
import type { Inventory } from '../model/Inventory';

export { inventoryLabels } from '../i18n/inventoryLabels';

/**
 * Explain a positive floor without attributing armored soldiers to a delivery.
 * @param t - Active catalog for the current validation message.
 * @param item - Protected entry in this inventory.
 * @returns A sentence suitable for both single-field and bulk failures.
 */
export function minimumReason(t: Dictionary, item: StockKey): string {
  return ranks.some((rank) => rank === item) ? t.protectedRank : t.reserved;
}

/** Build only the groups available in this save. Disabled add-ons never enter a batch.
 * @param stock - The selected warehouse's immutable starting inventory.
 * @returns Batch keys and the matching inventory panels for the current edition.
 */
export function inventoryGroups(stock: Inventory) {
  const enabled = extras.filter((key) => stock[key] !== undefined);
  return {
    ...groups,
    all: enabled.length ? [...groups.all, ...enabled] : groups.all,
    extras: enabled,
    workers: workers.filter((key) => stock[key] !== undefined),
  };
}
