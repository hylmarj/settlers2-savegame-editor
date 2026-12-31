import type { MilitaryChange } from '../model/MilitaryChange';
import type { MilitaryBuilding } from '../model/MilitaryBuilding';
import { matchesPost, type PostFilters } from './PostFilters';
import { SaveError } from '../core/SaveError';
import type { SaveErrorCode } from '../core/SaveErrorCode';
import type { EditableSave } from '../core/EditableSave';
import type { BulkError } from '../domain/BulkError';
import type { BulkMode } from '../domain/BulkMode';
import { EditSession } from '../domain/EditSession';
import type { SessionView } from '../domain/SessionView';
import type { PostOperation } from '../domain/PostOperation';
import type { PostBatchPreview } from '../domain/PostBatchPreview';
import { preparePostBatch } from '../domain/preparePostBatch';
import { canonicalName, editedSavName } from '../files/selection';
import { download } from '../files/transfer';
import { TransferError } from '../files/TransferError';
import type { TransferErrorCode } from '../files/TransferErrorCode';
import type { Building } from '../model/Building';
import type { StockKey } from '../model/StockKey';
import type { World } from '../model/World';
import { BuildingIndex } from './BuildingIndex';
import { ChangeSignal } from './ChangeSignal';

/**
 * Keep navigation, edits and export decisions together for one opened save.
 * Each command updates all affected state before notifying subscribers.
 * The browser may reject a download silently. Only the user can confirm
 * that they received the copy containing a particular set of quantities.
 *
 * @example
 * const doc = EditorDocument.fromGame(game, 'TRANS901 (1).DAT');
 * const stop = doc.subscribe(render);
 * doc.selectOwner(1);
 * doc.edit('boards', '1200');
 * doc.commit();
 * stop();
 */
export class EditorDocument {
  /** Expose the detected edition independently of the input name.
   * @returns The demo uses the Gold layout.
   */
  get edition() {
    return this.game?.edition ?? 'gold';
  }
  /** Stable addresses and localized map labels for this document. */
  readonly index: BuildingIndex;

  /** Drafts and undo history shared across all players in this document. */
  private readonly edits: EditSession;
  /** Subscribers to completed document commands, including download failures. */
  private readonly signal = new ChangeSignal();
  /** Most recently selected storage slot for each owner visited in the editor. */
  private readonly recent = new Map<number, number>();
  /** Original building whose draft receives the next inventory command. */
  private current: Building;
  private postId: number | undefined;
  private view: 'storage' | 'military' | 'find' = 'storage';
  private filters: PostFilters = {};
  /** Only summaries issued for this document and revision can authorize edits. */
  private previews: WeakMap<PostBatchPreview, readonly MilitaryChange[]> | undefined;
  /** Acknowledgement of an existing SAVE backup, independent of download receipt. */
  private backup = false;
  /** Dispatched fingerprint awaiting receipt. Different export contents invalidate it. */
  private pending: string | undefined;
  /** Fingerprint the user last acknowledged. Retained across edits so undo can restore it. */
  private lastConfirmed: string | undefined;
  /** Reason the latest export attempt could not prepare or dispatch a copy. */
  private lastFailure: SaveErrorCode | TransferErrorCode | undefined;

  /**
   * Prefer the sole human in RttR without reordering the map or the edit session.
   * The index puts the headquarters first within each group. If ownership is
   * ambiguous or that player has no storage, keep the first building on the map.
   * @param world - The game's decoded world or a synthetic example.
   * @param sourceName - Exact input basename, empty for an example.
   * @param exportName - DOS slot name or suggested RttR copy name, empty for an example.
   * @param game - Owner of the immutable source bytes, absent in demo mode.
   * @throws RangeError for an empty world or duplicate storage identifiers.
   */
  private constructor(
    world: World,
    readonly sourceName: string,
    readonly exportName: string,
    private readonly game?: EditableSave,
  ) {
    this.index = new BuildingIndex(world);
    const first = this.index.world.buildings[0];
    if (!first) throw new RangeError('No editable building');
    const human = this.index.soleHuman;
    this.current =
      this.edition === 'rttr' && human !== undefined
        ? (this.index.forOwner(human)[0] ?? first)
        : first;
    this.edits = new EditSession(this.index.world.buildings, world.military);
    // A player can keep a garrison even after losing every warehouse.
    this.postId = (
      world.military?.find((p) => p.owner === (human ?? this.current.owner)) ?? world.military?.[0]
    )?.id;
  }

  /**
   * Open the exact world whose bytes will be patched. Preserve the selected
   * filename even when it identifies a renamed copy or a short slot alias.
   * @param game - Verified save from the binary decoder.
   * @param sourceName - Original basename supplied by the file picker.
   * @returns An independent document with no backup acknowledgement.
   * @throws RangeError if the name is invalid for the detected format.
   * @example EditorDocument.fromGame(game, 'S900').exportName // 'TRANS900.DAT'
   */
  static fromGame(game: EditableSave, sourceName: string): EditorDocument {
    const exportName =
      game.edition === 'rttr' ? editedSavName(sourceName) : canonicalName(sourceName);
    if (!exportName) throw new RangeError('Unknown inventory filename');
    return new EditorDocument(game.world, sourceName, exportName, game);
  }

  /**
   * Allow normal editing and undo without retaining any game bytes.
   * @param world - Synthetic map and starting inventories.
   * @returns An example document with downloads disabled.
   * @throws RangeError for an empty world or duplicate storage identifiers.
   * @example const example = EditorDocument.demo(demoWorld());
   */
  static demo(world: World): EditorDocument {
    return new EditorDocument(world, '', '');
  }

  /**
   * Listen for completed commands, including failed export attempts.
   * @param callback - Read the current document when this function runs.
   * @returns An unsubscribe function for disposal when the view closes.
   */
  subscribe(callback: () => void): () => void {
    return this.signal.subscribe(callback);
  }

  /**
   * Distinguish the tutorial from an opened inventory.
   * @returns True when the document has no binary source.
   */
  get isDemo(): boolean {
    return this.game === undefined;
  }

  /**
   * Read quantities, changes and bulk previews without exposing edit commands.
   * @returns A live read-only view covering all verified inventories.
   */
  get session(): SessionView {
    return this.edits;
  }

  /**
   * Resolve the current player and storage address together.
   * @returns The selected building with its original inventory.
   */
  get selected(): Building {
    return this.current;
  }

  /** Read the active map without discarding either selection.
   * @returns True while the military directory is open.
   */
  get militaryMode(): boolean {
    return this.view === 'military';
  }

  /** Report whether each field belongs to its own warehouse.
   * @returns True when the stock finder is active.
   */
  get finding(): boolean {
    return this.view === 'find';
  }

  /**
   * Compare one item within the selected player's stores. The map retains
   * the last selection even when another row receives keyboard focus.
   * @returns Nothing. Changing the view does not change any quantity.
   */
  findStock(): void {
    this.edits.commit();
    this.previews = undefined;
    this.view = 'find';
    this.signal.emit();
  }

  /**
   * Type in a finder row without changing the map selection or the bulk target.
   * @param id - Stable address of a warehouse owned by the active player.
   * @param item - Stock key available in this row.
   * @param text - Complete draft, including an unfinished quantity.
   * @returns Nothing. Validation is shared with the single-building view.
   * @throws RangeError if a stale row belongs to another player or view.
   */
  editRow(id: number, item: StockKey, text: string): void {
    this.checkRow(id);
    this.edits.edit(id, item, text);
    this.inventoryChanged();
  }

  /**
   * Apply a quick increment with the same ceiling and validation as a bulk edit.
   * @param id - Active player's storage record.
   * @param item - Visible field to increment.
   * @param amount - Positive shortcut value.
   * @returns Nothing. An invalid or overflowing addition is ignored.
   * @throws RangeError if a stale row belongs to another player or view.
   */
  increment(id: number, item: StockKey, amount: number): void {
    this.checkRow(id);
    if (!this.edits.apply(id, [item], 'add', String(amount))) this.inventoryChanged();
  }

  /**
   * Reset one item across the displayed stores as one reversible change.
   * @param ids - Addresses after applying the player's filters.
   * @param item - Visible stock column.
   * @returns Nothing. Hidden rows and other columns are preserved.
   * @throws RangeError if an address or item is no longer available.
   */
  restoreRows(ids: readonly number[], item: StockKey): void {
    for (const id of ids) this.checkRow(id);
    this.edits.resetItem(ids, item);
    this.inventoryChanged();
  }

  /**
   * Reject stale events before they can write to a different player's store.
   * @param id - Inventory address supplied by the rendered row.
   * @returns Nothing for a valid target.
   * @throws RangeError outside the current finder scope.
   */
  private checkRow(id: number): void {
    if (!this.finding || this.index.get(id).owner !== this.current.owner) {
      throw new RangeError('Outside the selected stock view');
    }
  }

  /** Switch workspaces without recording navigation as an edit.
   * @param military - True to browse military buildings.
   * @returns Nothing. Both directories keep their selection.
   */
  showMilitary(military: boolean): void {
    this.edits.commit();
    this.previews = undefined;
    this.view = military ? 'military' : 'storage';
    this.signal.emit();
  }

  /** Read the current post, including an edited post that just left a filter.
   * @returns The selected revision or undefined if the search was empty.
   */
  get post(): MilitaryBuilding | undefined {
    return this.postId === undefined ? undefined : this.edits.military.get(this.postId);
  }

  /** Read the current military query.
   * @returns Immutable filter values shared by the controls and directory.
   */
  get postFilters(): PostFilters {
    return this.filters;
  }

  /** Find the matching military records in file order.
   * @returns Revisions to show on both the map and in the list.
   */
  get visiblePosts(): readonly MilitaryBuilding[] {
    const ledger = this.edits.military;
    return ledger.posts
      .map((p) => ledger.get(p.id))
      .filter((p) => matchesPost(p, p !== ledger.original(p.id), this.filters));
  }

  /** Reconcile the selection on explicit filter changes only. Editing a
   * matching post must never shift controls to a neighbour under the pointer.
   * @param query - Complete replacement query. An empty object clears it.
   * @returns Nothing. The first match is selected if needed.
   */
  filterPosts(query: PostFilters): void {
    this.previews = undefined;
    this.filters = Object.freeze({ ...query });
    const rows = this.visiblePosts;
    if (!rows.some((p) => p.id === this.postId)) this.postId = rows[0]?.id;
    this.signal.emit();
  }

  /**
   * Freeze a proposed action before any of its targets can leave the filter.
   * The UI receives per-post results and totals. A copy, an old preview or a preview
   * from a different save cannot be used to confirm a batch.
   * @param owner - A player slot, or 'all' to include every visible owner.
   * @param operation - Action to attempt at each matching post.
   * @param rank - Requested recruitment rank for addSoldier or fillRanks.
   * @returns Read-only counts and outcomes. Storage has no military targets.
   * @example const summary = doc.previewPosts(0, 'fillRanks', 4);
   */
  previewPosts(
    owner: PostBatchPreview['owner'],
    operation: PostOperation,
    rank?: number,
  ): PostBatchPreview {
    const rows = this.militaryMode ? this.visiblePosts : [];
    const { preview, changes } = preparePostBatch(rows, owner, operation, rank);
    this.previews ??= new WeakMap();
    this.previews.set(preview, changes);
    return preview;
  }

  /**
   * Commit exactly the posts summarized in the preview as one undo step.
   * @param preview - Summary obtained from previewPosts on this document.
   * @returns True after a change. Empty, foreign or obsolete previews do nothing.
   * @example if (summary.changed) doc.applyPosts(summary);
   */
  applyPosts(preview: PostBatchPreview): boolean {
    const changes = this.previews?.get(preview);
    if (!changes?.length) return false;
    this.edits.updatePosts(changes);
    this.inventoryChanged();
    return true;
  }

  /** Reveal a marker from the directory or the combined review.
   * @param id - Post to reveal, clearing a conflicting filter if needed.
   * @returns Nothing. The warehouse selection is retained.
   */
  choosePost(id: number): void {
    this.selectPost(id);
    this.signal.emit();
  }

  /** Submit one validated edit in the current military building.
   * @param target - Changed fields. Rank counts form one atomic edit.
   * @returns Nothing. No operation is possible without a selected post.
   */
  editPost(target: Omit<MilitaryChange, 'id'>): void {
    if (!this.militaryMode || this.postId === undefined) return;
    this.edits.updatePost(this.postId, target);
    this.inventoryChanged();
  }

  /** Apply a military selection before notifying observers.
   * @param id - Valid post in this document's original save.
   * @returns Nothing. An unknown id fails before navigation changes.
   */
  private selectPost(id: number): void {
    const ledger = this.edits.military;
    const post = ledger.get(id);
    this.edits.commit();
    if (!matchesPost(post, post !== ledger.original(id), this.filters)) {
      this.previews = undefined;
      this.filters = {};
    }
    this.view = 'military';
    this.postId = id;
  }

  /**
   * Record a field edit against the active storage record.
   * @param item - Inventory entry in the selected building.
   * @param text - Complete input text, including incomplete numeric input.
   * @returns Nothing. Validation is available immediately through session.
   */
  edit(item: StockKey, text: string): void {
    this.edits.edit(this.current.id, item, text);
    this.inventoryChanged();
  }

  /**
   * Finish a typing gesture so the next edit creates a separate undo step.
   * @returns Nothing. Quantities and export status stay unchanged.
   */
  commit(): void {
    this.edits.commit();
    this.signal.emit();
  }

  /**
   * End the previous gesture and remember the choice for this player.
   * Validate first so a stale map target cannot split a typing gesture.
   * @param id - Storage record number from the open document.
   * @returns Nothing. Read selected to obtain the active building.
   * @throws RangeError if the record is missing.
   */
  choose(id: number): void {
    const next = this.index.get(id);
    this.edits.commit();
    this.select(next);
    this.signal.emit();
  }

  /**
   * Return to a player's last selected building or start at their first one.
   * @param owner - Zero-based player number from the open document.
   * @returns Nothing. The new building becomes the selection.
   * @throws RangeError if the player owns no editable building.
   */
  selectOwner(owner: number): void {
    const id = this.recent.get(owner) ?? this.index.forOwner(owner)[0]?.id;
    if (id === undefined) throw new RangeError('Unknown player');
    const finder = this.finding;
    this.edits.commit();
    this.select(this.index.get(id));
    if (finder) this.view = 'find';
    this.signal.emit();
  }

  /**
   * Reverse the latest edit across all players and show the affected stock.
   * @returns Nothing. An empty history leaves the current selection intact.
   */
  undo(): void {
    const id = this.edits.undo();
    if (typeof id === 'number') {
      const store = this.index.get(id);
      if (!this.finding || this.current.owner !== store.owner) this.select(store);
    } else if (id) this.selectPost(id.post);
    this.inventoryChanged();
  }

  /**
   * Restore the selected building's original quantities as one undo step.
   * @returns Nothing. Other buildings keep their pending changes.
   */
  reset(): void {
    if (this.finding) return;
    if (!this.militaryMode) this.edits.reset(this.current.id);
    else if (this.postId !== undefined) this.edits.updatePost(this.postId);
    this.inventoryChanged();
  }

  /**
   * Apply a bulk operation atomically to the selected building.
   * @param items - Inventory entries to update.
   * @param mode - Replace each quantity or add to it.
   * @param amount - Untrimmed operand from the bulk form.
   * @returns Null on success or a code describing why the draft was unchanged.
   * @example const error = doc.apply(['logs', 'boards'], 'add', '10');
   */
  apply(items: readonly StockKey[], mode: BulkMode, amount: string): BulkError | null {
    const error = this.edits.apply(this.current.id, items, mode, amount);
    if (error === null) this.inventoryChanged();
    else this.signal.emit();
    return error;
  }

  /**
   * Read the user's acknowledgement of an existing backup.
   * @returns True if the user has checked the backup box for this file.
   */
  get agreed(): boolean {
    return this.backup;
  }

  /**
   * Record backup consent separately from receipt of any exported revision.
   * @param value - Current state of the backup checkbox.
   * @returns Nothing. This does not mark any changes as saved.
   */
  set agreed(value: boolean) {
    this.backup = value;
    this.signal.emit();
  }

  /**
   * Check the same export requirements used by prepareDownload.
   * @returns True for a real save with backup consent and one or more valid edits,
   * provided no other fields contain incomplete or invalid input.
   */
  get canExport(): boolean {
    return this.exportTarget !== undefined;
  }

  /**
   * Report a synchronous failure from the most recent export attempt.
   * @returns A localizable error code, cleared by a retry or inventory change.
   */
  get failure(): SaveErrorCode | TransferErrorCode | undefined {
    return this.lastFailure;
  }

  /**
   * Verify the complete patch before handing a copy to the browser. Capture
   * the fingerprint before dispatch because a click listener may edit the
   * document. A later cancellation or refusal can be invisible to this code.
   * @returns Nothing. Read failure and prepared after the command completes.
   * @example if (doc.canExport) doc.prepareDownload();
   */
  prepareDownload(): void {
    const game = this.exportTarget;
    if (game) {
      this.edits.commit();
      this.pending = undefined;
      this.lastFailure = undefined;
      try {
        const revision = this.edits.fingerprint();
        const military = this.edits.military.changes;
        const stock = this.edits.changes();
        const bytes = military.length ? game.export(stock, military) : game.export(stock);
        download(bytes, this.exportName);
        if (revision === this.edits.fingerprint() && revision !== this.lastConfirmed) {
          this.pending = revision;
        }
      } catch (error) {
        this.lastFailure =
          error instanceof SaveError || error instanceof TransferError ? error.code : 'download';
      }
    }
    this.signal.emit();
  }

  /**
   * Check whether this exact revision awaits confirmation from the user.
   * @returns True for a dispatched, unconfirmed revision while its contents match.
   */
  get prepared(): boolean {
    return this.pending !== undefined;
  }

  /**
   * Acknowledge receipt of the current prepared revision. Changing inventory
   * invalidates the request so previous copies cannot confirm new changes.
   * @returns Nothing. A missing or obsolete request has no effect.
   */
  confirmSaved(): void {
    if (this.pending !== undefined) {
      this.lastConfirmed = this.pending;
      this.pending = undefined;
    }
    this.signal.emit();
  }

  /**
   * Compare current quantities with the last revision the user verified.
   * @returns True after explicit confirmation or undo back to that revision.
   */
  get confirmed(): boolean {
    return this.lastConfirmed !== undefined && this.lastConfirmed === this.edits.fingerprint();
  }

  /**
   * Determine whether replacing this document could lose real edits.
   * @returns True for unfinished input or changes still awaiting confirmation.
   */
  get unsaved(): boolean {
    return !this.isDemo && this.edits.dirty && !this.confirmed;
  }

  /**
   * Apply the export rules to the complete document, including hidden players.
   * @returns The source game when eligible, otherwise undefined.
   */
  private get exportTarget(): EditableSave | undefined {
    if (!this.backup || !this.edits.dirty || this.edits.entries.some((e) => e.value === null)) {
      return undefined;
    }
    return this.game;
  }

  /**
   * Update both navigation references before a command publishes its result.
   * @param building - A verified building from this document's index.
   * @returns Nothing. The selection becomes the player's most recent choice.
   */
  private select(building: Building): void {
    this.previews = undefined;
    this.view = 'storage';
    this.current = building;
    this.recent.set(building.owner, building.id);
  }

  /**
   * Discard obsolete export feedback. Keep the last confirmed fingerprint
   * so undo can restore it, even after edits to other players' inventories.
   * @returns Nothing. Observers see one consistent revision.
   */
  private inventoryChanged(): void {
    this.previews = undefined;
    this.lastFailure = undefined;
    if (this.pending !== undefined && this.pending !== this.edits.fingerprint()) {
      this.pending = undefined;
    }
    this.signal.emit();
  }
}
