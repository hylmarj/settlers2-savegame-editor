import type { PostBatchRow } from './PostBatchRow';
import type { MilitaryBuilding } from '../model/MilitaryBuilding';
import type { MilitaryChange } from '../model/MilitaryChange';
import type { PostBatchPreview } from './PostBatchPreview';
import { postMeasure, type PostMeasure, type PostOperation } from './PostOperation';
import { armorLimit, coinLimit, postDifference, revisePost, vacancies } from './postRules';

/**
 * Resolve a relative stock command without consuming space claimed by orders.
 * Clearing requests an actual zero. An active minimum will protect the post
 * when the same rules as the individual control validate that request.
 * @param post - Current garrison revision.
 * @param key - Physical stock to update, independent of delivery policy.
 * @param mode - Increment once, fill the available space or empty the post.
 * @returns Absolute target, or nothing if the source cannot supply this stock.
 */
function supply(post: MilitaryBuilding, key: 'coins' | 'armor', mode: 'add' | 'fill' | 'clear') {
  const count = post[key];
  if (count === null || count === undefined) return;
  const limit = key === 'coins' ? coinLimit(post) : armorLimit(post);
  if (count > limit) return;
  const target = mode === 'add' ? Math.min(count + 1, limit) : limit;
  return { id: post.id, [key]: mode === 'clear' ? 0 : target };
}

/**
 * Add only the requested rank, never replacing an existing resident.
 * Distinguish a full building from a post with room but no remaining
 * allocation for that rank.
 * @param post - Current garrison and limits from the decoder.
 * @param rank - Requested recruitment rank, from zero through four.
 * @param fill - True to use every available place up to the rank ceiling.
 * @returns New counts or nothing if a restriction prevents recruitment.
 */
function recruit(post: MilitaryBuilding, rank: number | undefined, fill: boolean) {
  const room = vacancies(post);
  if (!post.ranks || room === null || !post.editableCount) return;
  if (rank === undefined || !Number.isInteger(rank) || rank < 0 || rank >= post.ranks.length)
    return;
  const ranks = [...post.ranks];
  const count = ranks[rank]!;
  const allowance = (post.rankLimits?.[rank] ?? post.capacity) - count;
  if (allowance < 0 || (room > 0 && allowance === 0)) return;
  const add = Math.min(room, allowance);
  ranks[rank] = count + (fill ? add : Math.min(add, 1));
  return { id: post.id, ranks };
}

/**
 * Convert every resident or leave one defender. A soldier wearing armor
 * cannot be removed, so this soldier takes priority over an unarmored
 * higher rank. Two protected residents make a reduction impossible.
 * The shared rank validator rejects that entire target.
 * @param post - Current occupants, excluding soldiers on missions.
 * @param rank - Uniform target rank. Omit to keep one defender at their current rank.
 * @returns A whole roster or nothing if there is no verified defender.
 */
function regroup(post: MilitaryBuilding, rank?: number) {
  if (!post.ranks || !post.present) return;
  const candidates = post.armoredRanks?.some(Boolean) ? post.armoredRanks : post.ranks;
  const keep = rank ?? candidates.reduce((best, n, i) => (n > 0 ? i : best), 0);
  const count = rank === undefined ? 1 : post.present;
  return { id: post.id, ranks: post.ranks.map((_, i) => (i === keep ? count : 0)) };
}

/** Every action maps to one absolute request, just like an individual control. */
const commands: Record<
  PostOperation,
  (post: MilitaryBuilding, rank: number | undefined) => MilitaryChange | undefined
> = {
  addCoin: (post) => supply(post, 'coins', 'add'),
  fillCoins: (post) => supply(post, 'coins', 'fill'),
  clearCoins: (post) => supply(post, 'coins', 'clear'),
  enableCoins: ({ id }) => ({ id, acceptsCoins: true }),
  disableCoins: ({ id }) => ({ id, acceptsCoins: false }),
  addSoldier: (post, rank) => recruit(post, rank, false),
  fillRanks: (post, rank) => recruit(post, rank, true),
  generals: (post) => regroup(post, 4),
  privates: (post) => regroup(post, 0),
  oneDefender: (post) => regroup(post),
  addArmor: (post) => supply(post, 'armor', 'add'),
  fillArmor: (post) => supply(post, 'armor', 'fill'),
  clearArmor: (post) => supply(post, 'armor', 'clear'),
  enableArmor: ({ id }) => ({ id, acceptsArmor: true }),
  disableArmor: ({ id }) => ({ id, acceptsArmor: false }),
};

// Only a successfully validated revision reaches these readers.
const measure: Record<PostMeasure, (post: MilitaryBuilding) => number | boolean> = {
  coins: (post) => post.coins!,
  acceptsCoins: (post) => post.acceptsCoins!,
  armor: (post) => post.armor!,
  acceptsArmor: (post) => post.acceptsArmor!,
  present: (post) => post.present!,
  generals: (post) => post.ranks![4]!,
  privates: (post) => post.ranks![0]!,
};

/**
 * Validate each proposed target against the same constraints as a single edit.
 * A protected post is skipped. Programming errors must still reach the caller.
 * @param post - Revision used to compute the request.
 * @param target - Proposed change, absent for unavailable operations.
 * @returns A verified revision or nothing if this post is restricted.
 * @throws Propagates unexpected exceptions outside the range validation contract.
 */
function eligible(post: MilitaryBuilding, target: MilitaryChange | undefined) {
  if (!target) return;
  try {
    return revisePost(post, target);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return undefined;
  }
}

/**
 * Count a promotion once even though two rank totals change. A removal
 * reduces headcount and a delivery policy always changes one switch.
 * @param post - State before applying this batch.
 * @param change - Sparse, nonempty change from one action.
 * @returns Unsigned number of affected units.
 */
function affected(post: MilitaryBuilding, change: MilitaryChange): number {
  if (change.coins !== undefined) return Math.abs(change.coins - post.coins!);
  if (change.armor !== undefined) return Math.abs(change.armor - post.armor!);
  if (!change.ranks) return 1;
  let added = 0;
  let removed = 0;
  for (const [rank, count] of change.ranks.entries()) {
    const delta = count - post.ranks![rank]!;
    if (delta > 0) added += delta;
    else removed -= delta;
  }
  return Math.max(added, removed);
}

/**
 * Plan one military action from a snapshot of the filtered map. An explicit
 * player selection narrows that snapshot and can never reveal hidden posts.
 * No draft or history changes until the document accepts the preview.
 * @param posts - Visible revisions in file order, each appearing once.
 * @param owner - A player slot or the explicit all-players option.
 * @param operation - Action to evaluate independently at each post.
 * @param rank - Rank for addSoldier and fillRanks only.
 * @returns A frozen summary and validated, absolute targets for one undo step.
 * @throws RangeError when a caller supplies an unknown action.
 */
export function preparePostBatch(
  posts: readonly MilitaryBuilding[],
  owner: PostBatchPreview['owner'],
  operation: PostOperation,
  rank?: number,
) {
  if (!Object.hasOwn(commands, operation)) throw new RangeError('Unknown military action');
  const changes: MilitaryChange[] = [];
  const rows: PostBatchRow[] = [];
  const read = measure[postMeasure[operation]];
  let restricted = 0;
  let reserved: number | null = 0;
  let units = 0;
  for (const [index, post] of posts.entries()) {
    if (owner !== 'all' && post.owner !== owner) continue;
    const point = { id: post.id, marker: index + 1 };
    reserved = reserved === null || post.reserved === null ? null : reserved + post.reserved;
    const next = eligible(post, commands[operation](post, rank));
    if (!next) {
      rows.push(Object.freeze({ ...point, status: 'restricted' }));
      restricted++;
      continue;
    }
    const change = postDifference(post, next);
    rows.push(
      Object.freeze({
        ...point,
        status: change ? 'changed' : 'unchanged',
        before: read(post),
        after: read(next),
      }),
    );
    if (!change) continue;
    changes.push(change);
    units += affected(post, change);
  }
  const selected = rows.length;
  const changed = changes.length;
  const unchanged = selected - changed - restricted;
  const preview: PostBatchPreview = Object.freeze({
    owner,
    operation,
    rank,
    rows: Object.freeze(rows),
    selected,
    changed,
    restricted,
    unchanged,
    units,
    reserved,
  });
  return { preview, changes: Object.freeze(changes) };
}
