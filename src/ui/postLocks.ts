import type { EditableSave } from '../core/EditableSave';
import type { Dictionary } from '../i18n/Dictionary';
import type { MilitaryBuilding } from '../model/MilitaryBuilding';

/**
 * Explain a protected roster using only facts exposed by the decoder.
 * A reservation in Gold takes up a place but does not prevent rank edits.
 * In RttR a reservation or stored armor protects the entire roster.
 * @param post - Current post with at least one roster permission withheld.
 * @param edition - Rules that apply to the decoded post.
 * @param labels - Military messages in the current language.
 * @returns Known restrictions, or a cautious message for opaque soldier states.
 */
function rosterLock(
  post: MilitaryBuilding,
  edition: EditableSave['edition'],
  labels: Dictionary['posts'],
): string {
  if (post.present === 0) return labels.lockEmpty;
  const reasons = [];
  if (edition === 'rttr') {
    if (post.reserved) reasons.push(labels.lockReserved);
    if (post.armor) reasons.push(labels.lockArmor);
  }
  return reasons.join(' ') || labels.locked;
}

/**
 * Describe the existing restrictions without deriving new permissions.
 * A locked delivery switch with otherwise editable coins indicates a
 * protected order. A fully locked post may instead be undergoing capture
 * or have an invalid record, so a pending order alone proves nothing there.
 * @param post - Selected building after applying pending edits.
 * @param edition - Edition determined when opening the save.
 * @param labels - Localized descriptions of the supported lock reasons.
 * @returns Text for the notice, or an empty string when all controls are available.
 */
export function postLockMessage(
  post: MilitaryBuilding,
  edition: EditableSave['edition'],
  labels: Dictionary['posts'],
): string {
  if (!post.editableCoins) {
    if (edition === 'gold') {
      if (post.acceptsCoins === null) return labels.lockPolicy;
      if (post.incomingCoins === null) return labels.lockOrders;
    }
    return post.present === 0 ? labels.lockEmpty : labels.locked;
  }

  const reasons = new Set<string>();
  if (!post.editableRanks || !post.editableCount) reasons.add(rosterLock(post, edition, labels));
  if (!post.editableDelivery) reasons.add(post.incomingCoins ? labels.lockDelivery : labels.locked);
  return [...reasons].join(' ');
}
