import type { Dictionary } from '../i18n/Dictionary';
import { numbers } from '../i18n/numbers';
import type { StockKey } from '../model/StockKey';
import type { EditorDocument } from '../app/EditorDocument';
import { limitFor } from '../model/limits';
import { minimumReason } from './inventoryLabels';

/**
 * Explain an invalid quantity consistently in both inventory views.
 * @param t - Language active when the field is rendered.
 * @param item - Stock key used for the ceiling and protected-rank explanation.
 * @param minimum - Count already reserved or protected by the game.
 * @param original - Loaded quantity, always legal even above the editing ceiling.
 * @returns A range, or the only safe value if that range is empty.
 */
export function quantityError(
  t: Dictionary,
  item: StockKey,
  minimum: number,
  original: number,
): string {
  const limit = limitFor(item);
  const message =
    minimum > limit
      ? numbers(t, t.keepOriginal, { original })
      : numbers(t, t.whole, { minimum, limit });
  return minimum > 0 ? message + ' ' + minimumReason(t, item) : message;
}

/**
 * Open a single inventory from search or review. Wait for the new inputs
 * to mount and avoid stealing focus if another building was chosen meanwhile.
 * @param doc - Current save.
 * @param id - Stable inventory address.
 * @param item - Stock key used as the input id in the inventory.
 * @returns Nothing. Focus moves after rendering.
 */
export function revealStock(doc: EditorDocument, id: number, item: StockKey): void {
  doc.choose(id);
  requestAnimationFrame(() => {
    if (doc.selected.id !== id) return;
    const field = document.getElementById(item);
    field?.focus({ preventScroll: true });
    field?.scrollIntoView?.({ block: 'center', inline: 'nearest' });
  });
}
