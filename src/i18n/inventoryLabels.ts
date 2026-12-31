import type { EditableSave } from '../core/EditableSave';
import type { Dictionary } from './Dictionary';
import type { Language } from './Language';
import { rttr, rttrItemOverrides } from './rttr';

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
