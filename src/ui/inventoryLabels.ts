import type { Dictionary } from '../i18n/Dictionary';
import type { Language } from '../i18n/Language';
import type { EditableSave } from '../core/EditableSave';
import type { StockKey } from '../model/StockKey';
import { ranks } from '../model/items';
import { rttr, rttrItemOverrides } from '../i18n/rttr';
import { groups } from '../model/groups';
import { extras, workers } from '../model/extra';
import type { Inventory } from '../model/Inventory';

const localized = new WeakMap<
  Dictionary,
  Record<
    EditableSave['edition'],
    (typeof rttr)[Language] & Dictionary['items'] & Dictionary['groups']
  >
>();
/**
 * Cache both editions together. Switching files in one tab can reuse the
 * same language object even when the item names in the new save differ.
 * @param t - Active catalog shared by the editor and review.
 * @param edition - Format detected when the current save was opened.
 * @returns Localized item and group labels for this edition.
 */
export function inventoryLabels(t: Dictionary, edition: EditableSave['edition']) {
  const previous = localized.get(t);
  if (previous) return previous[edition];
  const locale = t.locale as Language;
  const gold = { ...rttr[locale], ...t.items, ...t.groups };
  const labels = { gold, rttr: { ...gold, ...rttrItemOverrides[locale] } };
  localized.set(t, labels);
  return labels[edition];
}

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
