import type { EditableSave } from '../core/EditableSave';
import type { PostBatchRow } from '../domain/PostBatchRow';
import type { PostMeasure, PostOperation } from '../domain/PostOperation';
import { postMeasure } from '../domain/PostOperation';
import { batch } from '../i18n/batch';
import type { Dictionary } from '../i18n/Dictionary';
import type { Language } from '../i18n/Language';
import { count } from '../i18n/numbers';
import type { MilitaryBuilding } from '../model/MilitaryBuilding';
import { inventoryLabels } from './inventoryLabels';
import { orderHint } from './postLabels';
import { postLockMessage, rosterLock } from './postLocks';

/**
 * Explain a rejected roster target without treating every armored soldier as a block.
 * A general wearing armor, for instance, can stay when all soldiers become generals.
 * @param post - Current garrison with the decoder's edit permissions.
 * @param operation - Rejected recruitment, conversion or reduction.
 * @param edition - Gold reservations can leave the other places editable.
 * @param t - Active translations, including the names of the rank restrictions.
 * @returns The relevant restriction supported by the current record.
 */
function rosterReason(
  post: MilitaryBuilding,
  operation: PostOperation,
  edition: EditableSave['edition'],
  t: Dictionary,
): string {
  if (!post.editableRanks || !post.editableCount) return rosterLock(post, edition, t.posts);
  const equipped = post.armoredRanks ?? [];
  const target = { generals: 4, privates: 0 } as const;
  if (operation === 'generals' || operation === 'privates') {
    if (equipped.some((n, i) => n > 0 && i !== target[operation])) return t.postBatch.protected;
  }
  if (operation === 'oneDefender' && equipped.reduce((sum, n) => sum + n, 0) > 1)
    return t.postBatch.protected;
  return batch[t.locale as Language].quota;
}

/**
 * Explain only restrictions for the selected action. In particular a coin order
 * alone tells us nothing about whether spare armor can be delivered.
 * @param post - Same revision the planner rejected.
 * @param operation - Requested action.
 * @param edition - Game determining whether pending coin requests can be restored.
 * @param t - Active translations at the time the preview is read.
 * @returns A specific reason where the save provides one, otherwise a general lock notice.
 */
function restriction(
  post: MilitaryBuilding,
  operation: PostOperation,
  edition: EditableSave['edition'],
  t: Dictionary,
): string {
  const field = postMeasure[operation];
  if (field === 'acceptsArmor' && post.incomingArmor)
    return t.posts.lockArmor + ' ' + t.postBatch.orders + ' ' + post.incomingArmor;
  if (!post.editableCoins) return postLockMessage(post, edition, t.posts);
  if (field === 'acceptsCoins') {
    if (!post.editableDelivery && post.incomingCoins) return t.posts.lockDelivery;
    return orderHint(post, t) ?? t.posts.locked;
  }
  if (field === 'acceptsArmor') return t.posts.locked;
  if (field === 'armor' || field === 'coins') {
    const minimum = field === 'armor' ? post.minimumArmor : post.minimumCoins;
    return minimum ? inventoryLabels(t, edition).minimum + ' ' + minimum : t.posts.locked;
  }
  return rosterReason(post, operation, edition, t);
}

/**
 * Expose reserved slots when an apparent vacancy cannot be filled. Clearing stock
 * and leaving just one defender are not subject to a "full building" explanation.
 * @param post - Unchanged building.
 * @param operation - Command already satisfied at this post.
 * @param t - Active translations for capacities and orders.
 * @returns A short explanation of the ceiling or the unchanged status.
 */
function unchanged(post: MilitaryBuilding, operation: PostOperation, t: Dictionary): string {
  const limit = batch[t.locale as Language].limit;
  if (operation === 'addCoin' || operation === 'fillCoins')
    return post.incomingCoins ? t.posts.orders + ' ' + post.incomingCoins : limit;
  if (operation === 'addArmor' || operation === 'fillArmor')
    return post.incomingArmor ? t.postBatch.orders + ' ' + post.incomingArmor : limit;
  if (operation === 'addSoldier' || operation === 'fillRanks')
    return post.reserved ? t.posts.reserved + ' ' + post.reserved : limit;
  return t.postBatch.unchanged;
}

/**
 * Format the measured quantity or one explicit policy value.
 * @param amount - Validated number of pieces or switch state.
 * @param t - Current language.
 * @returns Text suitable for either side of the change arrow.
 */
function value(amount: number | boolean, t: Dictionary): string {
  if (typeof amount === 'number') return count(t, amount);
  return amount ? t.posts.on : t.posts.off;
}

/**
 * Describe the exact, immutable result rather than predicting how much will fit.
 * @param row - One outcome from the current proposal.
 * @param operation - Action shared by all rows.
 * @param post - Current building supplying the order and equipment details.
 * @param edition - Format that determines rank names and restrictions.
 * @param t - Active catalog, resolved again on a language change.
 * @returns A restriction or the relevant before and after counts.
 * @example postBatchLabel(row, 'fillCoins', post, 'gold', en)
 */
export function postBatchLabel(
  row: PostBatchRow,
  operation: PostOperation,
  post: MilitaryBuilding,
  edition: EditableSave['edition'],
  t: Dictionary,
): string {
  if (row.status === 'restricted') return restriction(post, operation, edition, t);
  const items = inventoryLabels(t, edition);
  const field = postMeasure[operation];
  const labels = {
    coins: items.coins,
    armor: t.postBatch.stock,
    acceptsCoins: t.posts.delivery,
    acceptsArmor: t.postBatch.delivery,
    present: t.posts.present,
    generals: items.generals,
    privates: items.privates,
  } satisfies Record<PostMeasure, string>;
  const current = labels[field] + ' ' + value(row.before, t);
  if (row.status === 'unchanged') return current + ' · ' + unchanged(post, operation, t);
  const hint = field === 'acceptsCoins' && orderHint(post, t);
  return current + ' → ' + value(row.after, t) + (hint ? ' · ' + hint : '');
}
