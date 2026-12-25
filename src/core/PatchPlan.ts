import type { Building } from '../model/Building';
import type { Change } from '../model/Change';
import { limitFor } from '../model/limits';
import type { World } from '../model/World';
import { goldStockKeys } from './stockOffsets';
import type { StorageIndex } from './StorageIndex';
import { SaveError } from './SaveError';
import { DosEdits } from './DosEdits';
import type { GoldMilitaryPatch } from './GoldMilitaryPatch';

const identity = ['id', 'buildingId', 'owner', 'type', 'x', 'y'] as const;

/** Validate a batch before writing any bytes and verify the resulting copy. */
export class PatchPlan {
  /** All addresses in the fixed-size export, checked byte by byte. */
  private readonly transaction = new DosEdits();
  private readonly military?: GoldMilitaryPatch;
  /** Replacement words keyed by absolute byte offset. Unchanged targets are omitted. */
  private readonly edits = new Map<number, number>();

  /**
   * Resolve every requested address against the same immutable save. Reject
   * duplicate targets so results never depend on iteration order.
   * @param storage - Trusted inventory addresses from the original decoder.
   * @param changes - Complete list of proposed new quantities.
   * @param planMilitary - Optional military planner using the same byte transaction.
   * @throws SaveError if any edit is invalid or all are redundant.
   */
  constructor(
    private readonly storage: StorageIndex,
    changes: readonly Change[],
    planMilitary?: (edits: DosEdits) => GoldMilitaryPatch,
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
      this.transaction.word(offset, value);
      storage.stageReserve(id, item, value, this.transaction);
    }
    if (planMilitary) this.military = planMilitary(this.transaction);
    if (!this.transaction.bytes.size) throw new SaveError('invalidChange');
  }

  /**
   * Apply the approved bytes to a detached copy, preserving unknown fields and extra data.
   * @param original - Immutable input bytes belonging to this plan.
   * @returns Fresh bytes with only the approved fields written.
   */
  apply(original: Uint8Array): Uint8Array {
    return this.transaction.apply(original);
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
    this.transaction.verify(original, copy);
    this.military?.verify(decoded.military);
    const before = this.storage.list();
    if (before.length !== decoded.buildings.length) throw new SaveError('verification');
    before.forEach((b, index) => this.verifyBuilding(b, decoded.buildings[index]));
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
    for (const item of goldStockKeys) {
      const expected = this.edits.get(this.storage.address(before.id, item)) ?? before.stock[item];
      if (after.stock[item] !== expected) throw new SaveError('verification');
    }
  }
}
