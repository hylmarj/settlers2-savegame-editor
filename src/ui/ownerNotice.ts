import type { EditorDocument } from '../app/EditorDocument';
import type { Dictionary } from '../i18n/Dictionary';

/**
 * Decide which players to flag before download. In RttR the full lobby
 * determines whether there is a sole human, even after losing every store.
 * A computer can be an ally, so only Gold uses the opponent convention.
 * @param doc - Open document with the detected edition and original lobby.
 * @param owners - Distinct edited slots in player order, including invalid drafts.
 * @param t - Active catalog for the notice, slot labels and list separators.
 * @returns A localized notice or undefined when no reminder is needed.
 */
export function ownerNotice(
  doc: Pick<EditorDocument, 'index' | 'edition'>,
  owners: ReadonlySet<number>,
  t: Dictionary,
) {
  if (!owners.size) return;
  const affected = [...owners];
  if (doc.edition === 'gold') {
    return affected.some((owner) => owner !== 0) ? { id: 'opponent', text: t.opposing } : undefined;
  }

  const controllers = doc.index.world.controllers ?? [];
  const humans = controllers.filter((controller) => controller === 'human');
  const neutral = humans.length !== 1 || affected.some((owner) => !controllers[owner]);
  const listed = neutral ? affected : affected.filter((owner) => controllers[owner] === 'computer');
  if (!listed.length) return;

  const labels = listed.map((owner) => doc.index.ownerLabel(owner, t));
  const template = neutral ? t.reviewPlayers : t.computerEdits;
  return {
    id: neutral ? 'review-players' : 'opponent',
    // Return names from a function to keep replacement patterns such as $& literal.
    text: template.replace('{players}', () => new Intl.ListFormat(t.locale).format(labels)),
  };
}
