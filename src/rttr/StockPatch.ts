import type { MilitaryPatch } from './MilitaryPatch';
import { soldierRanks } from './layout';
import type { Change } from '../model/Change';
import { limitFor } from '../model/limits';
import { SaveError } from '../core/SaveError';
import type { snapshot } from './snapshot';

/** Accumulate changes to one warehouse at a time and player-wide deltas once per
 * item. Totals are checked after aggregation, so moving stock is order independent.
 */
export class StockPatch {
  private readonly writes = new Map<number, number>();
  private readonly deltas: Map<number, number>;
  private readonly view: DataView;
  /** Build a complete write set before allocating an output buffer.
   * @param data - Parsed, trusted addresses from this snapshot only.
   * @param raw - Original uncompressed game data.
   * @param changes - At most one edit per inventory and key.
   * @param military - Validated military deltas sharing these player totals.
   * @throws SaveError for empty or unsafe batches.
   */
  constructor(
    private readonly data: ReturnType<typeof snapshot>,
    private readonly raw: Uint8Array,
    changes: readonly Change[],
    military?: MilitaryPatch,
  ) {
    this.deltas = new Map(military?.deltas);
    this.view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
    const seen = new Set<number>();
    for (const change of changes) this.plan(change, seen);
    if (!this.writes.size && !military?.edits.changed) throw new SaveError('invalidChange');
    for (const [offset, delta] of this.deltas) this.adjust(offset, delta);
    if (data.version >= 14) this.checkArmor();
  }
  /** An armored soldier counts towards both the rank and its protected subset.
   * Check player totals after all transfers have been combined.
   * @returns Nothing when every edited rank still covers its protected subset.
   * @throws SaveError if the resulting rank would be smaller than its armored subset.
   */
  private checkArmor() {
    for (const start of this.data.totals.values()) {
      const armor = start + this.data.keys.length * 4;
      for (const [index, rank] of soldierRanks.entries()) {
        const next = this.writes.get(start + this.data.keys.indexOf(rank) * 4);
        if (next !== undefined && next < this.view.getUint32(armor + index * 4))
          throw new SaveError('invalidChange');
      }
    }
  }
  /** Translate an absolute visual quantity into the matching available and owner deltas.
   * @param change - One validated UI target, rechecked at the file boundary.
   * @param seen - Visual offsets already requested, including no-ops.
   * @returns Nothing. Invalid or conflicting edits abort the whole transaction.
   * @throws SaveError when a target is missing, repeated or outside its editable range.
   */
  private plan({ id, item, value }: Change, seen: Set<number>) {
    const record = this.data.records.get(id);
    const index = this.data.keys.indexOf(item);
    if (!record || index < 0 || typeof item !== 'string') throw new SaveError('invalidChange');
    const offset = record.start + 9 * index;
    if (seen.has(offset)) throw new SaveError('invalidChange');
    seen.add(offset);
    if (!Number.isInteger(value)) throw new SaveError('invalidChange');
    const delta = value - this.view.getUint32(offset);
    if (!delta) return;
    const building = record.building;
    if (value < building.minimum![item]! || value > limitFor(item))
      throw new SaveError('invalidChange');
    this.writes.set(offset, value);
    this.adjust(offset + 4, delta);
    const total = this.data.totals.get(building.owner)! + index * 4;
    this.deltas.set(total, (this.deltas.get(total) ?? 0) + delta);
  }
  /** Reject unsigned underflow and overflow before DataView can wrap a value.
   * @param offset - Uncompressed byte index of a counter.
   * @param delta - Signed difference, possibly aggregated across buildings.
   * @returns Nothing. The counter is added to the pending transaction.
   * @throws SaveError for a result outside the unsigned 32-bit range.
   */
  private adjust(offset: number, delta: number) {
    const result = this.view.getUint32(offset) + delta;
    if (result < 0 || result > 0xffffffff) throw new SaveError('invalidChange');
    this.writes.set(offset, result);
  }
  /** Apply exactly the validated big-endian words to a detached copy.
   * @returns New snapshot, ready for compression.
   */
  apply() {
    const copy = new Uint8Array(this.raw);
    const view = new DataView(copy.buffer);
    for (const [at, value] of this.writes) view.setUint32(at, value);
    return copy;
  }
  /** Check every byte after decoding the actual candidate, including untouched reservations.
   * @param output - A newly decoded uncompressed candidate.
   * @returns Nothing. A changed byte outside the plan invalidates the file.
   * @throws SaveError on a missing, unexpected or misencoded change.
   */
  verify(output: Uint8Array) {
    if (output.length !== this.raw.length) throw new SaveError('verification');
    const view = new DataView(output.buffer, output.byteOffset, output.byteLength);
    for (let i = 0; i < output.length;) {
      const value = this.writes.get(i);
      if (value === undefined) {
        if (output[i] !== this.raw[i]) throw new SaveError('verification');
        i++;
      } else {
        if (view.getUint32(i) !== value) throw new SaveError('verification');
        i += 4;
      }
    }
  }
}
