import type { snapshot } from './snapshot';
import type { MilitaryRecord } from './MilitaryRecord';
import { requireEdit, type SnapshotEdits } from './SnapshotEdits';

/** Military search and use event IDs from nobMilitary::handleEvent. */
export type MilitaryTimer = 1 | 2 | 3 | 4;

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
   * @param kind - Coin search (1), promotion (2), armor search (3) or equipment (4).
   * @returns Nothing. The manager link is deferred until the queue is complete.
   */
  private schedule(at: number, home: number, kind: MilitaryTimer) {
    const id = this.timers.next + this.added.length;
    const delay = kind === 1 || kind === 3 ? 200 : 100;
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
   * @param at - Offset of the timer in the building definition.
   * @param size - Bytes consumed by the pointer and any inline definition.
   * @param kind - Coin search (1), promotion (2), armor search (3) or equipment (4).
   * @returns Address of the matching manager link, or undefined for no timer.
   */
  private link(post: MilitaryRecord, at: number, size: number, kind: MilitaryTimer) {
    const id = this.view.getUint32(at);
    if (!id) return;
    const link = this.timers.links.get(id);
    requireEdit(size === 22 && link !== undefined && this.timers.references.get(id) === 2);
    requireEdit(this.view.getUint32(at + 4) === post.id && this.view.getUint32(at + 16) === kind);
    return link;
  }
  /** Keep existing deadlines when possible. A queued search checks the
   * policy again when it fires. A use event can consume real inventory.
   * @param post - Target post and original event offsets.
   * @param search - Whether enabling deliveries or releasing space warrants a search.
   * @param use - Whether the new state has supplies and an eligible soldier.
   * @param cancel - Whether the pending promotion or equipment event must be removed.
   * @param item - Supply whose independent timer pair is being reconciled.
   * @returns Nothing. Both ends of any changed timer join the same transaction.
   */
  update(
    post: MilitaryRecord,
    search: boolean,
    use: boolean,
    cancel: boolean,
    item: 'coins' | 'armor' = 'coins',
  ) {
    const [orderAt, useAt, useBytes, orderKind, useKind] =
      item === 'coins'
        ? ([post.header + 10, post.promotion, post.promotionBytes, 1, 2] as const)
        : ([post.armorOrder, post.armorUpgrade, post.armorUpgradeBytes, 3, 4] as const);
    const order = this.link(post, orderAt, useAt - orderAt, orderKind);
    const queued = this.link(post, useAt, useBytes, useKind);
    if (search && order === undefined) this.schedule(orderAt, post.id, orderKind);
    if (use && queued === undefined) this.schedule(useAt, post.id, useKind);
    if (cancel && queued !== undefined) {
      this.edits.replace(useAt, 22, new Uint8Array(4));
      this.edits.replace(queued, 4, new Uint8Array(0));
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
