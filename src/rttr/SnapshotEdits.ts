import { SaveError } from '../core/SaveError';
import { MAX_PAYLOAD_BYTES } from './bzip';

/** Guard an export precondition. A rejected operation never publishes a partial plan.
 * @param valid - Range, reference or identity check required by the writer.
 * @returns Nothing when the requested replacement is safe.
 * @throws SaveError if the requested change cannot be represented.
 */
export function requireEdit(valid: unknown): asserts valid {
  if (!valid) throw new SaveError('invalidChange');
}

/** Fixed and variable replacements use the original snapshot's coordinates.
 * Sorting once avoids shifting every subsequent address after inserting a soldier.
 */
export class SnapshotEdits {
  private readonly edits: { at: number; size: number; replacement: Uint8Array }[] = [];
  /** Indicate whether the transaction contains a change.
   * @returns True for a plan with at least one replacement.
   */
  get changed() {
    return this.edits.length > 0;
  }
  /** Queue a replacement span. No input bytes are modified.
   * @param at - First byte to replace in the original snapshot.
   * @param size - Original field size, zero for an insertion.
   * @param replacement - New bytes, empty for a deletion.
   * @returns Nothing. Bounds and ordering are checked together when applying.
   */
  replace(at: number, size: number, replacement: Uint8Array) {
    this.edits.push({ at, size, replacement });
  }
  /** Queue one checked network-order counter.
   * @param at - Offset of the original counter.
   * @param value - New unsigned value, checked before encoding to prevent wraparound.
   * @returns Nothing. The four-byte replacement joins the plan.
   */
  integer(at: number, value: number) {
    requireEdit(Number.isInteger(value) && value >= 0 && value <= 0xffffffff);
    const word = new Uint8Array(4);
    new DataView(word.buffer).setUint32(0, value);
    this.replace(at, 4, word);
  }
  /** Copy original spans and replacements in one linear pass.
   * @param source - Detached snapshot after the shared inventory updates.
   * @returns Rebuilt snapshot or the input buffer when there are no edits.
   */
  apply(source: Uint8Array) {
    if (!this.changed) return source;
    const length = this.edits.reduce((n, e) => n + e.replacement.length - e.size, source.length);
    requireEdit(length >= 0 && length <= MAX_PAYLOAD_BYTES);
    const out = new Uint8Array(length);
    let read = 0,
      write = 0;
    for (const { at, size, replacement } of this.edits.sort((a, b) => a.at - b.at)) {
      requireEdit(at >= read && at + size <= source.length);
      out.set(source.subarray(read, at), write);
      write += at - read;
      out.set(replacement, write);
      write += replacement.length;
      read = at + size;
    }
    out.set(source.subarray(read), write);
    return out;
  }
}
