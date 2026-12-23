import type { Building } from '../model/Building';
import type { Inventory } from '../model/Inventory';
import type { StockKey } from '../model/StockKey';
import { extras, workers } from '../model/extra';
import { itemIds } from '../model/items';
import { limitFor } from '../model/limits';
import type { BulkMode } from './BulkMode';
import type { Entry } from './Entry';
import { parseQuantity } from './parseQuantity';

/**
 * Immutable working copy of a single storage record.
 *
 * The original numbers remain shared across revisions. Only fields that differ
 * in spelling are stored as text. Undo can retain a previous revision without
 * copying the rest of the world or losing an incomplete value.
 */
export class InventoryDraft {
  /** Changes in catalog order. Leading zeroes alone do not count as a change. */
  readonly entries: readonly Entry[];
  /**
   * Resolve the lower bound used by both individual edits and bulk operations.
   * @param item - An entry in this building's stock.
   * @returns The count protected by reservations or armor, or zero when unrestricted.
   */
  minimumFor(item: StockKey): number {
    return this.minimum[item] ?? 0;
  }

  /**
   * Find the reservation or armored rank that sets the lower bound for a
   * shared quantity. Break ties by stock key so reordering or translating
   * the inventory cannot change which item the preview names.
   *
   * @param items - Fields selected for this building only.
   * @param mode - A replacement must cover every floor. An increment starts at zero.
   * @returns The highest positive floor and its item, or undefined if zero is allowed.
   * @example draft.batchMinimum(['logs', 'boards'], 'set') // { item: 'boards', minimum: 2 }
   */
  batchMinimum(items: Iterable<StockKey>, mode: BulkMode) {
    if (mode === 'add') return undefined;
    let highest: { item: StockKey; minimum: number } | undefined;
    for (const item of items) {
      const minimum = this.minimumFor(item);
      if (minimum === 0) continue;
      if (
        !highest ||
        minimum > highest.minimum ||
        (minimum === highest.minimum && item < highest.item)
      ) {
        highest = { item, minimum };
      }
    }
    return highest;
  }

  /**
   * Construct one revision from a snapshot and private text overrides.
   *
   * @param id - Stable index into the storage table.
   * @param stock - Frozen copy of the imported quantities, shared across revisions.
   * @param minimum - Per-field floors imposed by reservations and armor.
   * @param edits - Private overrides for fields touched by the user.
   */
  private constructor(
    readonly id: number,
    readonly stock: Inventory,
    private readonly minimum: Partial<Inventory>,
    private readonly edits: ReadonlyMap<StockKey, string> = new Map(),
  ) {
    this.entries = this.review();
  }

  /**
   * Capture the initial stock once, isolating history from the supplied model.
   *
   * @param building - A verified building returned by the save reader.
   * @returns An unmodified draft with its original quantities.
   */
  static from(building: Building): InventoryDraft {
    return new InventoryDraft(
      building.id,
      Object.freeze({ ...building.stock }),
      building.minimum ?? {},
    );
  }

  /**
   * Read a field without normalizing its spelling or dropping invalid input.
   *
   * @param item - Inventory entry to display.
   * @returns The latest input or the original quantity in decimal notation.
   */
  text(item: StockKey): string {
    return this.edits.get(item) ?? String(this.stock[item]);
  }

  /**
   * Obtain the usable numeric value of a field for arithmetic and review.
   *
   * @param item - Inventory entry to inspect.
   * @returns Its current quantity, or null while invalid.
   */
  value(item: StockKey): number | null {
    const text = this.text(item),
      original = this.stock[item];
    if (original === undefined) return null;
    if (text === String(original)) return original;
    const value = parseQuantity(text, limitFor(item), original);
    return value !== null && value >= this.minimumFor(item) ? value : null;
  }

  /**
   * Create one revision from an entire operation. Existing overrides outside
   * the requested fields are retained, even if they are currently invalid.
   *
   * @param patch - New raw field texts indexed by item.
   * @returns The new draft, or this instance when every text is unchanged.
   * @example
   * const next = draft.withValues(new Map([['boards', '120']]));
   * // next.text('boards') is '120'. The original draft keeps its old value.
   * @throws RangeError when the save has no such field.
   */
  withValues(patch: ReadonlyMap<StockKey, string>): InventoryDraft {
    const next = new Map(this.edits);
    let modified = false;
    for (const [item, text] of patch) {
      if (this.stock[item] === undefined) throw new RangeError('Unknown stock key');
      if (text === this.text(item)) continue;
      modified = true;
      if (text === String(this.stock[item])) next.delete(item);
      else next.set(item, text);
    }
    return modified ? new InventoryDraft(this.id, this.stock, this.minimum, next) : this;
  }

  /**
   * Remove all local edits, without applying the input ceilings to saved data.
   *
   * @returns A pristine revision, or the same revision if already pristine.
   */
  reset(): InventoryDraft {
    return this.edits.size === 0 ? this : new InventoryDraft(this.id, this.stock, this.minimum);
  }

  /**
   * Compute the summary once per revision, keeping sort order independent
   * of the sequence in which the user selected fields.
   *
   * @returns Immutable entries for numeric changes and invalid fields.
   */
  private review(): readonly Entry[] {
    const result: Entry[] = [];
    for (const item of [...itemIds, ...extras, ...workers]) {
      if (!this.edits.has(item)) continue;
      const before = this.stock[item]!;
      const value = this.value(item);
      if (value !== before) result.push(Object.freeze({ id: this.id, item, before, value }));
    }
    return Object.freeze(result);
  }
}
