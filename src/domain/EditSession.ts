import type { MilitaryBuilding } from '../model/MilitaryBuilding';
import type { MilitaryChange } from '../model/MilitaryChange';
import { PostLedger } from './PostLedger';
import { postDifference, revisePost } from './postRules';
import type { Building } from '../model/Building';
import type { Change } from '../model/Change';
import type { Inventory } from '../model/Inventory';
import type { StockKey } from '../model/StockKey';
import type { BatchPreview } from './BatchPreview';
import { isBulkError, type BulkError } from './BulkError';
import type { BulkMode } from './BulkMode';
import type { Entry } from './Entry';
import { InventoryDraft } from './InventoryDraft';
import { prepareBatch } from './prepareBatch';
import type { TypingGesture } from './TypingGesture';
import type { UndoEntry } from './UndoEntry';

const HISTORY_LIMIT = 100;

/**
 * Coordinates drafts and a chronological undo history for one save.
 *
 * The UI can switch languages, players and buildings without rebuilding the
 * session. A command can affect several garrisons or inventories. The session has
 * no dependency on the binary layout, browser or translation catalogs.
 *
 * @example
 * const session = new EditSession(game.world.buildings);
 * session.edit(0, 'boards', '1200');
 * session.commit();
 * const bytes = game.export(session.changes());
 */
export class EditSession {
  /** Original building references distinguish identical storage IDs in different saves. */
  private readonly sources = new Map<number, Building>();
  /** Latest revision by storage slot. Map insertion order determines review order. */
  private readonly drafts = new Map<number, InventoryDraft>();
  /** Earlier revisions from all players, grouped by the action that changed them. */
  private readonly history: UndoEntry[] = [];
  private readonly ledger: PostLedger;
  /** Open gesture and its starting revision, kept separate until commit or undo. */
  private typing: TypingGesture | undefined;
  /** Combined review rows, invalidated whenever a draft is replaced. */
  private summary: readonly Entry[] | undefined;
  /** Serialized review used to compare pending and confirmed exports within this session. */
  private cachedFingerprint: string | undefined;

  /**
   * Open one editing session with a fixed set of verified storage records.
   *
   * @param buildings - Buildings in review order. Keep the original references
   * for summary queries. The session takes a snapshot of their quantities.
   * @param posts - Verified posts kept in a separate address space.
   * @throws RangeError if two buildings claim the same storage record.
   */
  constructor(buildings: readonly Building[], posts: readonly MilitaryBuilding[] = []) {
    this.ledger = new PostLedger(posts);
    for (const building of buildings) {
      if (this.drafts.has(building.id)) throw new RangeError('Duplicate storage record');
      this.sources.set(building.id, building);
      this.drafts.set(building.id, InventoryDraft.from(building));
    }
  }

  /**
   * Resolve a building from this document before reading a cached summary.
   * The original object identifies the source. Only the draft's frozen
   * snapshot supplies quantities, even if a caller mutates its own copy.
   *
   * @param building - Exact building object supplied when opening this session.
   * @returns Imported quantities shared by all revisions of this building.
   * @throws RangeError if the slot is absent or belongs to a different object.
   * @example
   * const initial = doc.session.originalStock(doc.selected);
   * doc.edit('boards', '1200');
   * // initial.boards still holds the count from the opened save.
   */
  originalStock(building: Building): Inventory {
    const { id } = building;
    if (this.sources.get(id) !== building) {
      throw new RangeError('Building does not belong to this session');
    }
    return this.draft(id).stock;
  }

  /**
   * Read a field for display, including invalid or unfinished text.
   *
   * @param id - Storage record number, not a row number in a sorted view.
   * @param item - Inventory entry to inspect.
   * @returns The exact current text.
   * @throws RangeError if the storage record is unknown.
   */
  text(id: number, item: StockKey): string {
    return this.draft(id).text(item);
  }

  /**
   * Read a quantity with the same validation used for the export review.
   * A temporarily empty field must stay distinguishable from a count of zero.
   *
   * @param id - Storage record number from the current save.
   * @param item - Inventory entry to inspect.
   * @returns The usable quantity or null if the current text is invalid.
   * @throws RangeError if the storage record is unknown.
   */
  value(id: number, item: StockKey): number | null {
    return this.draft(id).value(item);
  }

  /**
   * Apply a single input event. Consecutive keystrokes in the same field
   * undo together. Returning to the starting text cancels the gesture.
   *
   * @param id - Storage record number.
   * @param item - Inventory entry being typed.
   * @param text - Complete raw contents of the field after the event.
   * @returns Nothing. The new state is immediately available for review.
   * @throws RangeError if the storage record is unknown.
   */
  edit(id: number, item: StockKey, text: string): void {
    const current = this.draft(id);
    const next = current.withValues(new Map([[item, text]]));
    if (this.typing?.item !== item || this.typing.before.id !== id) this.commit();
    const before = this.typing?.before ?? current;
    this.typing = before.text(item) === text ? undefined : { before, item };
    this.replace(next);
  }

  /**
   * Close a typing gesture, for example on blur. The draft already contains
   * the current text, so committing has no effect on validation or export.
   *
   * @returns Nothing. Repeated calls without new input are harmless.
   */
  commit(): void {
    if (!this.typing) return;
    this.remember(this.typing.before);
    this.typing = undefined;
  }

  /**
   * Report the lower bound even when the operand is too large or malformed
   * and the preview cannot supply a numeric result.
   * @param id - Storage record number from the current save.
   * @param items - Inventory entries selected for the batch.
   * @param mode - Replace existing values or add to them.
   * @returns The strictest selected minimum, or zero for an increment.
   * @throws RangeError if the storage record is unknown.
   */
  minimumAmount(id: number, items: readonly StockKey[], mode: BulkMode): number {
    return this.draft(id).batchMinimum(items, mode)?.minimum ?? 0;
  }

  /**
   * Preview all selected fields, including unchanged quantities. This reads
   * pending keystrokes without committing them or creating an undo step.
   *
   * @param id - Storage record number.
   * @param items - Inventory entries to select. Duplicate keys count once.
   * @param mode - Replace existing values or add to them.
   * @param amount - Untrimmed operand from the bulk editor.
   * @returns Current and proposed totals or the same rejection as apply.
   * @throws RangeError if the storage record is unknown.
   * @example
   * const result = session.preview(3, ['logs', 'boards'], 'set', '50');
   * if (!isBulkError(result)) console.log(result.after); // 100
   */
  preview(
    id: number,
    items: readonly StockKey[],
    mode: BulkMode,
    amount: string,
  ): BatchPreview | BulkError {
    const batch = prepareBatch(this.draft(id), items, mode, amount);
    return isBulkError(batch) ? batch : batch.preview;
  }

  /**
   * Apply an atomic operation to one building. Only a new draft adds an undo step.
   * Rejections leave the drafts, history and current gesture untouched.
   *
   * @param id - Storage record number.
   * @param items - Inventory entries to modify.
   * @param mode - Replace existing values or add to them.
   * @param amount - Untrimmed operand from the bulk editor.
   * @returns Null on success or the same rejection as the preview.
   * @throws RangeError if the storage record is unknown.
   * @example
   * session.apply(3, ['logs', 'boards'], 'add', '50');
   */
  apply(id: number, items: readonly StockKey[], mode: BulkMode, amount: string): BulkError | null {
    const current = this.draft(id);
    const batch = prepareBatch(current, items, mode, amount);
    if (isBulkError(batch)) return batch;
    this.record(current, current.withValues(batch.patch));
    return null;
  }

  /**
   * Restore one stock column and preserve every other draft, including invalid
   * text. Stage all rows first so an unsupported item cannot cause a partial reset.
   * @param ids - Visible inventory addresses. Repeated addresses count once.
   * @param item - The single column to restore from the immutable originals.
   * @returns Nothing. Only a nonempty change consumes a history step.
   * @throws RangeError for an unknown building or unsupported stock key.
   */
  resetItem(ids: readonly number[], item: StockKey): void {
    const before: InventoryDraft[] = [];
    const after: InventoryDraft[] = [];
    for (const id of new Set(ids)) {
      const current = this.draft(id);
      const next = current.withValues(new Map([[item, String(current.stock[item])]]));
      if (next === current) continue;
      before.push(current);
      after.push(next);
    }
    if (!before.length) return;
    this.commit();
    this.remember({ stores: before });
    for (const draft of after) this.replace(draft);
  }

  /**
   * Restore one building to the imported quantities as a single operation.
   *
   * @param id - Storage record number to reset.
   * @returns Nothing. Other buildings keep their pending changes.
   * @throws RangeError if the storage record is unknown.
   */
  reset(id: number): void {
    const current = this.draft(id);
    this.record(current, current.reset());
  }

  /** Access current garrison values without exposing the ledger writer.
   * @returns Read-only lookup and change set for the military view.
   */
  get military(): Pick<PostLedger, 'posts' | 'original' | 'get' | 'changes'> {
    return this.ledger;
  }

  /** Add a validated military action to the same history as inventory edits.
   * @param id - Stable military id, independent of the inventory number.
   * @param target - Requested values or omit to restore the imported post.
   * @returns Nothing. Rejected actions and no-ops consume no history slot.
   */
  updatePost(id: number, target?: Omit<MilitaryChange, 'id'>): void {
    const current = this.ledger.get(id);
    const next = target ? revisePost(current, { ...target, id }) : this.ledger.original(id);
    if (postDifference(current, next)) this.recordPosts([next]);
  }

  /**
   * Validate every target against the same starting revisions. An invalid
   * command must leave even a pending inventory typing gesture untouched.
   * @param changes - Absolute targets, at most one per military building.
   * @returns Nothing. A batch that changes no values consumes no history.
   * @throws RangeError for duplicate, unknown or invalid targets.
   */
  updatePosts(changes: readonly MilitaryChange[]): void {
    const seen = new Set<number>();
    const revisions: MilitaryBuilding[] = [];
    for (const change of changes) {
      if (seen.has(change.id)) throw new RangeError('Duplicate military target');
      seen.add(change.id);
      const current = this.ledger.get(change.id);
      const next = revisePost(current, change);
      if (postDifference(current, next)) revisions.push(next);
    }
    if (revisions.length) this.recordPosts(revisions);
  }

  /**
   * Install a validated, nonempty transaction in one chronological slot.
   * @param revisions - Distinct successor states in directory order.
   * @returns Nothing. The next undo restores every preceding revision.
   */
  private recordPosts(revisions: readonly MilitaryBuilding[]): void {
    const posts = revisions.map(({ id }) => this.ledger.get(id));
    this.commit();
    this.remember({ posts });
    for (const revision of revisions) this.ledger.replace(revision);
    this.cachedFingerprint = undefined;
  }

  /**
   * Undo the active gesture first, otherwise the most recent committed action.
   *
   * @returns The storage id or first restored post address for navigation.
   * A batch restores all affected rows together. Returns undefined for an empty history.
   * @example
   * const session = new EditSession(game.world.buildings);
   * const id = game.world.buildings[0]!.id;
   * session.edit(id, 'boards', '');
   * session.commit();
   * const restoredId = session.undo(); // The empty field reverts to its original count.
   * const empty = session.undo(); // undefined because the history is exhausted.
   */
  undo(): number | { post: number } | undefined {
    const previous = this.typing?.before ?? this.history.pop();
    if (!previous) return undefined;
    this.typing = undefined;
    if ('posts' in previous) {
      for (const post of previous.posts) this.ledger.replace(post);
      this.cachedFingerprint = undefined;
      return { post: previous.posts[0]!.id };
    }
    if ('stores' in previous) {
      for (const store of previous.stores) this.replace(store);
      return previous.stores[0]!.id;
    }
    this.replace(previous);
    return previous.id;
  }

  /**
   * Test whether the user can step back, including inside an input field.
   * @returns True when a pending gesture or committed operation exists.
   */
  get canUndo(): boolean {
    return this.typing !== undefined || this.history.length > 0;
  }

  /**
   * Determine whether leaving the save risks discarding work.
   * @returns True for any changed quantity or invalid input.
   */
  get dirty(): boolean {
    return this.entries.length > 0 || this.ledger.changes.length > 0;
  }

  /**
   * Read one building's review rows without scanning other inventories.
   * Each draft owns its array, even when empty. The array identity therefore
   * identifies the revision and is restored when undo brings it back.
   *
   * @param id - Storage record number in this session.
   * @returns Frozen rows for this building in inventory order.
   * @throws RangeError if the storage record is unknown.
   */
  entriesFor(id: number): readonly Entry[] {
    return this.draft(id).entries;
  }

  /**
   * Collect the review rows for all buildings. Each draft precomputes its
   * rows and the session reuses the combined result until an edit occurs.
   *
   * @returns Immutable rows in building order and then inventory order.
   */
  get entries(): readonly Entry[] {
    if (this.summary) return this.summary;
    const rows: Entry[] = [];
    for (const draft of this.drafts.values()) rows.push(...draft.entries);
    this.summary = Object.freeze(rows);
    return this.summary;
  }

  /**
   * Prepare a complete set of writer commands. An invalid field anywhere
   * prevents a partial export, including in an unselected building.
   *
   * @returns Valid changes only, with unchanged fields omitted.
   * @throws RangeError if any quantity is incomplete or invalid.
   */
  changes(): readonly Change[] {
    return this.entries.map(({ id, item, value }) => {
      if (value === null) throw new RangeError('Unresolved inventory quantity');
      return { id, item, value };
    });
  }

  /**
   * Identify the current export state within this session. Equivalent valid
   * spellings produce the same result. Invalid inputs retain their raw text.
   * Repeated reads reuse the serialized rows until a draft is replaced.
   *
   * @returns A deterministic comparison string to retain after a download.
   * @example
   * const downloaded = session.fingerprint();
   * session.edit(0, 'logs', '500');
   * const changedSinceDownload = downloaded !== session.fingerprint();
   */
  fingerprint(): string {
    this.cachedFingerprint ??= JSON.stringify([
      this.entries.map(({ id, item, value }) => [id, item, value ?? this.text(id, item)]),
      this.ledger.changes,
    ]);
    return this.cachedFingerprint;
  }

  /**
   * Resolve a sparse record identifier without falling back to another player.
   *
   * @param id - Storage record in the currently open save.
   * @returns A verified building's active revision.
   * @throws RangeError for a missing or previously destroyed record.
   */
  private draft(id: number): InventoryDraft {
    const current = this.drafts.get(id);
    if (!current) throw new RangeError('Unknown storage record');
    return current;
  }

  /**
   * End any prior typing gesture and record an atomic change if necessary.
   *
   * @param current - Revision before the action.
   * @param next - Proposed successor, identical by reference for a no-op.
   * @returns Nothing. No-op actions consume no additional undo steps.
   */
  private record(current: InventoryDraft, next: InventoryDraft): void {
    this.commit();
    if (next === current) return;
    this.remember(current);
    this.replace(next);
  }

  /**
   * Retain a bounded history across all players, in edit order.
   *
   * @param previous - Revision to restore on undo.
   * @returns Nothing. Older revisions beyond the limit are discarded.
   */
  private remember(previous: UndoEntry): void {
    this.history.push(previous);
    if (this.history.length > HISTORY_LIMIT) this.history.shift();
  }

  /**
   * Publish one revision and invalidate its dependent review and fingerprint.
   *
   * @param draft - Revision to publish, including revisions restored by undo.
   * @returns Nothing. All other building revisions are shared unchanged.
   */
  private replace(draft: InventoryDraft): void {
    if (this.drafts.get(draft.id) === draft) return;
    this.drafts.set(draft.id, draft);
    this.summary = undefined;
    this.cachedFingerprint = undefined;
  }
}
