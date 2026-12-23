import { SaveError } from '../core/SaveError';

/**
 * Enforce one invariant of the binary grammar before trusting a count or offset.
 * @param valid - Condition derived from the current input, including bounds checks.
 * @returns Nothing when the check succeeds.
 * @throws SaveError on a malformed record.
 */
export function requireData(valid: boolean): asserts valid {
  if (!valid) throw new SaveError('inconsistent');
}

/** A bounded, forward-only reader. Snapshot integers use network byte order. */
export class Cursor {
  private offset = 0;
  private readonly view: DataView;
  /**
   * Respect the bounds of subarrays passed by the container reader.
   * @param bytes - A complete record, or the complete uncompressed snapshot.
   * @param little - Set only for the outer BinaryFile header.
   */
  constructor(
    readonly bytes: Uint8Array,
    private readonly little = false,
  ) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }
  /** Locate the next field for a later patch.
   * @returns Byte offset relative to the start of this view.
   */
  get position() {
    return this.offset;
  }
  /** Consume a span without allocating copies.
   * @param length - Number of bytes in the next field.
   * @returns Offset of the consumed span.
   * @throws SaveError when the span would cross the record boundary.
   */
  skip(length: number): number {
    const at = this.offset;
    this.offset += length;
    if (this.offset > this.bytes.length) throw new SaveError('truncated');
    return at;
  }
  /** Read a byte.
   * @returns A number between zero and 255.
   */
  byte() {
    return this.view.getUint8(this.skip(1));
  }
  /** Read an unsigned 16-bit field.
   * @returns The decoded value in this record's byte order.
   */
  word() {
    return this.view.getUint16(this.skip(2), this.little);
  }
  /** Read an unsigned 32-bit field.
   * @returns The decoded value in this record's byte order.
   */
  int() {
    return this.view.getUint32(this.skip(4), this.little);
  }
  /** Read a variable length vector count. A valid vector cannot exceed the snapshot.
   * @returns The number of elements, before multiplication by their byte width.
   * @throws SaveError on a length that cannot be represented in the file.
   */
  count() {
    let result = 0;
    for (let shift = 0; shift <= 28; shift += 7) {
      const part = this.byte();
      result += (part & 127) * 2 ** shift;
      if (part < 128) {
        requireData(result <= this.bytes.length);
        return result;
      }
    }
    throw new SaveError('inconsistent');
  }
  /** Restrict parsing to the following byte range.
   * @param length - Serialized byte length, excluding its own prefix.
   * @returns A view bounded by this record.
   */
  take(length: number) {
    return this.bytes.subarray(this.skip(length), this.offset);
  }
  /** Check that every field of a length-prefixed record was consumed.
   * @returns Nothing. Unexpected suffixes invalidate the entire document.
   */
  finish() {
    requireData(this.offset === this.bytes.length);
  }
}
