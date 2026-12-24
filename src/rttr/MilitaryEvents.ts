import type { snapshot } from './snapshot';
import type { MilitaryRecord } from './MilitaryRecord';
import { requireEdit, type SnapshotEdits } from './SnapshotEdits';

/** Balance the event-manager directory with the timer pointers stored by posts.
 * The first occurrence defines the timer. The manager holds its four-byte ID.
 */
export class MilitaryEvents {
  private readonly added: number[] = [];
  private removed = 0;
  /** Share the transaction and the original event-manager directory.
   * @param timers - Queue positions and reference counts from the complete graph.
   * @param view - Snapshot words in the original, uncompressed coordinate space.
   * @param frame - Exact simulation frame from the SAV header.
   * @param edits - Deferred byte replacements for the same transaction.
   */
  constructor(
    private readonly timers: ReturnType<typeof snapshot>['timers'],
    private readonly view: DataView,
    private readonly frame: number,
    private readonly edits: SnapshotEdits,
  ) {}
  /** Fill a null timer pointer with a new event definition. Delays use the lower
   * bound of the engine's own range without consuming the game's random generator.
   * @param at - Address of the null event pointer.
   * @param home - Owner of the new timer.
   * @param kind - Coin search (1) or promotion (2).
   * @returns Nothing. The manager link is deferred until the queue is complete.
   */
  private schedule(at: number, home: number, kind: 1 | 2) {
    const id = this.timers.next + this.added.length;
    const delay = kind === 1 ? 200 : 100;
    requireEdit(
      this.timers.next > this.timers.highest && id < 0xffffffff && this.frame + delay <= 0xffffffff,
    );
    const bytes = new Uint8Array(22);
    const event = new DataView(bytes.buffer);
    [id, home, this.frame, delay, kind].forEach((value, i) => event.setUint32(i * 4, value));
    event.setUint16(20, 65535 ^ id);
    this.edits.replace(at, 4, bytes);
    this.added.push(id);
  }
  /** Verify both ends of a military timer before relying on or deleting it.
   * A valid event has exactly one inline definition and one manager link.
   * @param post - Home building owning the event.
   * @param kind - Coin search (1) or promotion (2).
   * @returns Address of the matching manager link, or undefined for no timer.
   */
  private link(post: MilitaryRecord, kind: 1 | 2) {
    const order = post.header + 10;
    const at = kind === 1 ? order : post.promotion;
    const size = kind === 1 ? post.promotion - order : post.promotionBytes;
    const id = this.view.getUint32(at);
    if (!id) return;
    const link = this.timers.links.get(id);
    requireEdit(size === 22 && link !== undefined && this.timers.references.get(id) === 2);
    requireEdit(this.view.getUint32(at + 4) === post.id && this.view.getUint32(at + 16) === kind);
    return link;
  }
  /** Keep existing timers when possible. A queued order remains independent
   * of promotions, including while deliveries are disabled.
   * @param post - Target post and original event offsets.
   * @param search - Whether enabling deliveries or releasing space warrants a search.
   * @param promote - Whether the new state has a coin and a promotable soldier.
   * @param empty - Whether the new balance has no coins left.
   * @returns Nothing. New timers and any mandatory cancellation join the transaction.
   */
  update(post: MilitaryRecord, search: boolean, promote: boolean, empty: boolean) {
    const order = this.link(post, 1);
    const promotion = this.link(post, 2);
    if (search && order === undefined) this.schedule(post.header + 10, post.id, 1);
    if (promote && promotion === undefined) this.schedule(post.promotion, post.id, 2);
    if (empty && promotion !== undefined) {
      this.edits.replace(post.promotion, 22, new Uint8Array(4));
      this.edits.replace(promotion, 4, new Uint8Array(0));
      this.removed++;
    }
  }
  /** Update the queue count and replace the trailing instance counter with
   * any appended links followed by the new counter. Removed IDs stay retired.
   * @returns Nothing. This finalizes the event part of the plan.
   */
  finish() {
    if (!this.added.length && !this.removed) return;
    const { count, countAt, next, nextAt } = this.timers;
    this.edits.integer(countAt, count + this.added.length - this.removed);
    const bytes = new Uint8Array((1 + this.added.length) * 4);
    const queue = new DataView(bytes.buffer);
    this.added.forEach((value, i) => queue.setUint32(i * 4, value));
    queue.setUint32(bytes.length - 4, next + this.added.length);
    this.edits.replace(nextAt, 4, bytes);
  }
}
