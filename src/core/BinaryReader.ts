import { SaveError } from './SaveError';

/**
 * Little-endian reader for a bounded byte window. Take an entire record before
 * reading fixed fields. This keeps variable-length sections aligned even when
 * a field is ignored.
 */
export class BinaryReader {
  /** Byte window restricted to the supplied slice, even for a pooled Buffer. */
  private readonly view: DataView;
  /** First unconsumed byte. Random reads must end before this boundary. */
  private position = 0;

  /**
   * Read only the supplied view, including when it starts inside a larger buffer.
   * @param source - Addressable bytes of the file, starting at logical offset zero.
   * @example const reader = new BinaryReader(new Uint8Array(18));
   */
  constructor(source: Uint8Array) {
    this.view = new DataView(source.buffer, source.byteOffset, source.byteLength);
  }

  /**
   * Advance without copying a record or trusting its declared length.
   * @param length - Number of bytes to consume.
   * @returns Starting byte offset of the consumed block.
   * @throws SaveError if the length is negative, fractional or exceeds the file.
   * @example
   * const reader = new BinaryReader(new Uint8Array(18));
   * const header = reader.take(18); // Starts at byte zero.
   */
  take(length: number): number {
    if (
      !Number.isSafeInteger(length) ||
      length < 0 ||
      length > this.view.byteLength - this.position
    )
      throw new SaveError('truncated');
    const start = this.position;
    this.position += length;
    return start;
  }

  /**
   * Check that a field lies within bytes already consumed by this reader.
   * @param at - Absolute field address.
   * @param size - Byte width of the field.
   * @returns The checked address.
   * @throws SaveError for an out-of-window address.
   */
  private checked(at: number, size: number): number {
    if (!Number.isSafeInteger(at) || at < 0 || at > this.position - size)
      throw new SaveError('truncated');
    return at;
  }

  /**
   * Read one unsigned byte without moving the cursor.
   * @param at - Absolute offset returned by take plus a field displacement.
   * @returns Integer between zero and 255.
   * @throws SaveError if the address is invalid or the byte lies beyond the consumed region.
   */
  byte(at: number): number {
    return this.view.getUint8(this.checked(at, 1));
  }

  /**
   * Read an unsigned 16-bit field even at an odd address.
   * @param at - Byte address of the least significant byte.
   * @returns Unsigned word, including the free-slot sentinel 65535.
   * @throws SaveError if the address is invalid or either byte lies beyond the consumed region.
   * @example
   * const reader = new BinaryReader(Uint8Array.of(0x5c, 0x2b));
   * const signature = reader.word(reader.take(2)); // 11100
   */
  word(at: number): number {
    return this.view.getUint16(this.checked(at, 2), true);
  }

  /**
   * Read an unsigned 32-bit field without sign extension.
   * @param at - Byte address of the least significant byte.
   * @returns Unsigned double word used by table metadata.
   * @throws SaveError if the address is invalid or any of the four bytes lies beyond the consumed region.
   */
  dword(at: number): number {
    return this.view.getUint32(this.checked(at, 4), true);
  }
}
