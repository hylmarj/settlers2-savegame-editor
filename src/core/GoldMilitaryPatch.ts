import { postDifference, revisePost } from '../domain/postRules';
import type { MilitaryBuilding } from '../model/MilitaryBuilding';
import type { MilitaryChange } from '../model/MilitaryChange';
import type { DosEdits } from './DosEdits';
import type { DosTables } from './DosTables';
import { GoldBalances } from './GoldBalances';
import { cancelGoldOrders } from './GoldCoinOrders';
import { SaveError } from './SaveError';

/**
 * Convert a public request to a validated post revision. The codec uses
 * the original post, never UI-provided capabilities, eligibility or offsets.
 * @param post - Verified building, absent for a skipped or unknown structure.
 * @param change - Requested quantities for a single post.
 * @returns The immutable target with all derived counts recomputed.
 * @throws SaveError if the request exceeds any limit or addresses an invalid post.
 */
function target(post: MilitaryBuilding | undefined, change: MilitaryChange): MilitaryBuilding {
  if (!post || (change.ranks !== undefined && !Array.isArray(change.ranks)))
    throw new SaveError('invalidChange');
  try {
    return revisePost(post, change);
  } catch {
    throw new SaveError('invalidChange');
  }
}

/**
 * Write the absolute garrison total and its five rank bytes, preserving the
 * separately stored reservation count and capacity.
 * @param edits - Current transaction.
 * @param tables - Immutable file layout.
 * @param structure - Verified military structure address.
 * @param post - Complete revision with a nonempty, legal roster.
 * @returns Nothing. The garrison is found by backlink, never display position.
 */
function roster(
  edits: DosEdits,
  tables: DosTables,
  structure: number,
  post: MilitaryBuilding,
): void {
  const slot = tables.reader.word(structure + 20);
  const at = tables.garrisons.at(slot);
  edits.bytes.set(at + 6, post.present!);
  post.ranks!.forEach((count, i) => edits.bytes.set(at + 7 + i, count));
}

/**
 * Compare decoded identity, occupancy and deliveries as well as edited values.
 * Waiting requests cancelled in this transaction no longer exist on reload.
 * @param before - Target revision planned for a post.
 * @param after - Reopened military record at the corresponding table position.
 * @returns Whether player, location, stock, policy and the roster all agree.
 */
function matches(before: MilitaryBuilding, after: MilitaryBuilding): boolean {
  const keys = ['id', 'owner', 'type', 'x', 'y', 'present', 'reserved', 'incomingCoins'] as const;
  return keys.every((key) => before[key] === after[key]) && !postDifference(before, after);
}

/** Batch military writes in the same fixed-size transaction as inventory edits. */
export class GoldMilitaryPatch {
  /** Expected posts in their original garrison order. */
  private readonly expected: Map<number, MilitaryBuilding>;
  /** Destination flags whose direct waiting requests must be withdrawn. */
  private readonly cancelled = new Set<number>();
  /** Net changes across all affected posts of each player. */
  private readonly balances = new GoldBalances();

  /**
   * Resolve each requested post against the selection accepted at import.
   * Never issue two commands to the same structure, including redundant ones.
   * @param tables - DOS layout belonging to the original file.
   * @param posts - Verified, unfiltered garrison index.
   * @param changes - Complete military command list for one download.
   * @param edits - Staging area shared with inventory quantities.
   * @throws SaveError on a duplicate, protected or invalid command.
   */
  constructor(
    private readonly tables: DosTables,
    posts: readonly MilitaryBuilding[],
    changes: readonly MilitaryChange[],
    private readonly edits: DosEdits,
  ) {
    this.expected = new Map(posts.map((post) => [post.id, post]));
    const seen = new Set<number>();
    for (const change of changes) {
      if (seen.has(change.id)) throw new SaveError('invalidChange');
      seen.add(change.id);
      const before = this.expected.get(change.id);
      const after = target(before, change);
      const difference = postDifference(before!, after);
      if (!difference) continue;
      this.update(before!, after, difference);
      this.expected.set(after.id, after);
    }
    if (this.cancelled.size) cancelGoldOrders(tables, this.cancelled, edits);
    this.balances.write(tables, edits);
  }

  /**
   * The order count appears in two fields. Adding stock changes only the
   * low nibble. Cancelling orders must change the high nibble and the copy
   * at byte four in the same transaction.
   * @param before - Verified original post.
   * @param after - Post with all requested changes applied.
   * @param change - Fields whose values actually changed.
   * @returns Nothing. Saves the military bytes and owner deltas for this post.
   */
  private update(before: MilitaryBuilding, after: MilitaryBuilding, change: MilitaryChange): void {
    const structure = this.tables.structures.at(before.id);
    const orders = after.incomingCoins!;
    if (change.ranks) roster(this.edits, this.tables, structure, after);
    if (change.acceptsCoins !== undefined)
      this.edits.bytes.set(structure + 8, change.acceptsCoins ? 1 : 5);
    if (orders !== before.incomingCoins) {
      this.cancelled.add(this.tables.reader.word(structure + 1));
      this.edits.bytes.set(structure + 4, orders);
    }
    this.edits.bytes.set(structure + 16, (orders << 4) | after.coins!);
    this.balances.add(before, after);
  }

  /**
   * Check all posts in a freshly decoded file, even those outside the batch.
   * @param decoded - Reopened military records in garrison table order.
   * @returns Nothing if every post matches its intended state.
   * @throws SaveError for a missing, reordered or incorrectly changed post.
   */
  verify(decoded: readonly MilitaryBuilding[] | undefined): void {
    if (decoded?.length !== this.expected.size) throw new SaveError('verification');
    let index = 0;
    for (const post of this.expected.values()) {
      if (!matches(post, decoded[index++]!)) throw new SaveError('verification');
    }
  }
}
