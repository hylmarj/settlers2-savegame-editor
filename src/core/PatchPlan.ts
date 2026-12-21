import type { Building } from '../model/Building';
import type { Change } from '../model/Change';
import { limitFor } from '../model/limits';
import type { World } from '../model/World';
import { itemIds } from '../model/items';
import type { StorageIndex } from './StorageIndex';
import { SaveError } from './SaveError';

const identity = ['id', 'buildingId', 'owner', 'type', 'x', 'y'] as const;

/** Validate a batch before writing any bytes and verify the resulting copy. */
export class PatchPlan {
  /** Replacement words keyed by absolute byte offset. Unchanged targets are omitted. */
  private readonly edits = new Map<number, number>();

  /**
   * Resolve every requested address against the same immutable save. Reject
   * duplicate targets so results never depend on iteration order.
   * @param storage - Trusted inventory addresses from the original decoder.
   * @param changes - Complete list of proposed new quantities.
   * @throws SaveError if any edit is invalid or all are redundant.
   */
  constructor(
    private readonly storage: StorageIndex,
    changes: readonly Change[],
  ) {
    const seen = new Set<number>();
    for (const { id, item, value } of changes) {
      const offset = storage.address(id, item);
      if (seen.has(offset)) throw new SaveError('invalidChange');
      seen.add(offset);
      if (value === storage.get(id).stock[item]) continue;
      if (!Number.isInteger(value) || value < 0 || value > limitFor(item))
        throw new SaveError('invalidChange');
      this.edits.set(offset, value);
    }
    if (!this.edits.size) throw new SaveError('invalidChange');
  }

  /**
   * Apply words to a detached copy, preserving unknown fields and extra data.
   * @param original - Immutable input bytes belonging to this plan.
   * @returns Fresh bytes with only the approved quantities written.
   */
  apply(original: Uint8Array): Uint8Array {
    const copy = new Uint8Array(original);
    const view = new DataView(copy.buffer);
    for (const [offset, value] of this.edits) view.setUint16(offset, value, true);
    return copy;
  }

  /**
   * Verify both the byte-level diff and the inventory seen after re-parsing.
   * @param original - Original file, including uninterpreted tail data.
   * @param copy - Fully patched candidate.
   * @param decoded - World decoded independently from the candidate.
   * @returns Nothing if all changes match the plan.
   * @throws SaveError on any unintended difference or missing edit.
   */
  verify(original: Uint8Array, copy: Uint8Array, decoded: World): void {
    this.verifyBytes(original, copy);
    const before = this.storage.list();
    if (before.length !== decoded.buildings.length) throw new SaveError('verification');
    before.forEach((b, index) => this.verifyBuilding(b, decoded.buildings[index]));
  }

  /**
   * Check every difference, including bytes in fields that have no decoder.
   * @param original - Original byte window.
   * @param copy - Proposed export.
   * @returns Nothing if every difference is inside an approved two-byte field.
   * @throws SaveError on a length change or a write outside the planned fields.
   */
  private verifyBytes(original: Uint8Array, copy: Uint8Array): void {
    if (original.length !== copy.length) throw new SaveError('verification');
    for (let i = 0; i < original.length; i++) {
      if (original[i] !== copy[i] && !this.edits.has(i) && !this.edits.has(i - 1))
        throw new SaveError('verification');
    }
  }

  /**
   * Compare the complete inventory, including values omitted from this batch.
   * @param before - Original building in a known storage slot.
   * @param after - Building returned at the same position by the new decoder.
   * @returns Nothing when identity and all quantities match the intended result.
   * @throws SaveError if the building disappears, changes identity or has unexpected stock.
   */
  private verifyBuilding(before: Building, after: Building | undefined): void {
    if (!after || identity.some((key) => before[key] !== after[key]))
      throw new SaveError('verification');
    for (const item of itemIds) {
      const expected = this.edits.get(this.storage.address(before.id, item)) ?? before.stock[item];
      if (after.stock[item] !== expected) throw new SaveError('verification');
    }
  }
}
