import type { Dictionary } from '../i18n/Dictionary';
import type { Language } from '../i18n/Language';
import { rttr } from '../i18n/rttr';
import { groups } from '../model/groups';
import { extras, workers } from '../model/extra';
import type { Inventory } from '../model/Inventory';

const localized = new WeakMap<
  Dictionary,
  (typeof rttr)[Language] & Dictionary['items'] & Dictionary['groups']
>();
/** Join the two closed vocabularies at the presentation boundary.
 * @param t - Active catalog shared by the editor and review.
 * @returns Localized field and group labels, including the two RttR sections.
 */
export function inventoryLabels(t: Dictionary) {
  const previous = localized.get(t);
  if (previous) return previous;
  const labels = { ...rttr[t.locale as Language], ...t.items, ...t.groups };
  localized.set(t, labels);
  return labels;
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
