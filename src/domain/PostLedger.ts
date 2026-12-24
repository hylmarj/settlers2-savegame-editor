import type { MilitaryBuilding } from '../model/MilitaryBuilding';
import type { MilitaryChange } from '../model/MilitaryChange';
import { postDifference } from './postRules';

/** The inventory and post tables may use identical numeric ids. Keep their
 * revisions separate, while the parent session owns one chronological history. */
export class PostLedger {
  private readonly originals = new Map<number, MilitaryBuilding>();
  private readonly edits = new Map<number, MilitaryBuilding>();
  private cached: readonly MilitaryChange[] | undefined;

  /**
   * Index the verified records once for constant-time marker lookups.
   * @param posts - Military records in original file order.
   * @throws RangeError if two posts share one address.
   */
  constructor(readonly posts: readonly MilitaryBuilding[]) {
    for (const post of posts) {
      if (this.originals.has(post.id)) throw new RangeError('Duplicate military building');
      this.originals.set(post.id, post);
    }
  }

  /** Resolve the imported building, even after several edits.
   * @param id - Military building id.
   * @returns The original post.
   * @throws RangeError for an unknown address.
   */
  original(id: number): MilitaryBuilding {
    const source = this.originals.get(id);
    if (!source) throw new RangeError('Unknown military building');
    return source;
  }

  /** Look up the current values for a map marker or control.
   * @param id - Military building id.
   * @returns The latest immutable revision.
   */
  get(id: number): MilitaryBuilding {
    return this.edits.get(id) ?? this.original(id);
  }

  /** Restore or install one validated revision.
   * @param post - Snapshot from the rules or undo stack.
   * @returns Nothing. Restoring the original drops the edit entirely.
   */
  replace(post: MilitaryBuilding): void {
    if (postDifference(this.original(post.id), post)) this.edits.set(post.id, post);
    else this.edits.delete(post.id);
    this.cached = undefined;
  }

  /** Collect sparse edits in file order. Reapplying the same changes in a
   * different order must yield the same export fingerprint.
   * @returns A stable, immutable command list until the next post edit.
   */
  get changes(): readonly MilitaryChange[] {
    if (!this.cached) {
      const commands: MilitaryChange[] = [];
      for (const post of this.posts) {
        const revision = this.edits.get(post.id);
        if (revision) commands.push(postDifference(post, revision)!);
      }
      this.cached = Object.freeze(commands);
    }
    return this.cached;
  }
}
