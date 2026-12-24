import { SaveError } from './SaveError';

/** A fixed-size DOS transaction. Storage and military planners contribute
 * exact byte values before a single copy is made. The replay check rejects
 * missing writes as well as stray changes elsewhere in the source.
 */
export class DosEdits {
  /** Final unsigned bytes by absolute address, including unchanged high bytes. */
  readonly bytes = new Map<number, number>();

  /**
   * Record a little-endian word after the caller has checked its domain limit.
   * @param at - Low byte offset inside a verified record.
   * @param value - Unsigned 16-bit value.
   * @returns Nothing. Both bytes become part of the transaction.
   */
  word(at: number, value: number): void {
    this.bytes.set(at, value & 255);
    this.bytes.set(at + 1, value >>> 8);
  }

  /**
   * Record a table counter or cursor. These are stored in double words even
   * though the DOS order allocation never exceeds 15,000 slots.
   * @param at - Start of the four-byte descriptor field.
   * @param value - Recomputed count or slot index.
   * @returns Nothing. The new descriptor value is staged for export.
   */
  dword(at: number, value: number): void {
    this.word(at, value & 65535);
    this.word(at + 2, value >>> 16);
  }

  /**
   * Materialize a new copy after all requests and owner balances pass.
   * @param source - Original TRANS file including opaque sections.
   * @returns A detached candidate with the same length.
   */
  apply(source: Uint8Array): Uint8Array {
    const copy = new Uint8Array(source);
    for (const [at, value] of this.bytes) copy[at] = value;
    return copy;
  }

  /**
   * Compare every output byte with the intended transaction. In particular,
   * touching a low nibble does not authorize an arbitrary high nibble change.
   * @param source - Immutable file that supplied the write addresses.
   * @param copy - Candidate returned by the writer.
   * @returns Nothing on an exact match.
   * @throws SaveError if the copy changed size or contains any unexpected byte.
   */
  verify(source: Uint8Array, copy: Uint8Array): void {
    if (source.length !== copy.length) throw new SaveError('verification');
    // The full scan performs no hash lookups for unchanged bytes in large files.
    for (let at = 0; at < copy.length; at++) {
      if (copy[at] !== source[at] && !this.bytes.has(at)) throw new SaveError('verification');
    }
    for (const [at, value] of this.bytes) {
      if (copy[at] !== value) throw new SaveError('verification');
    }
  }
}
