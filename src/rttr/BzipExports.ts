/** The three functions and local memory exported by third-party/bzip2/bridge.c. */
export interface BzipExports extends WebAssembly.Exports {
  /** Private to one operation. The address space has a hard limit of 80 MiB. */
  readonly memory: WebAssembly.Memory;
  /**
   * Reserve contiguous space for input followed by output.
   * @param size - Combined byte length.
   * @returns Address of the input buffer, or zero when allocation failed.
   */
  malloc(size: number): number;
  /**
   * Compress a payload to a single level 9 stream.
   * @param address - Byte offset of the input.
   * @param length - Number of input bytes.
   * @param capacity - Maximum number of bytes available after the input.
   * @returns Compressed length or a negative status code.
   */
  encode(address: number, length: number, capacity: number): number;
  /**
   * Check both CRCs and consume the whole stream, including its end marker.
   * @param address - Byte offset of the compressed data.
   * @param length - Size of the compressed stream.
   * @param expected - Exact expected output length.
   * @returns Decoded length or a negative status code.
   */
  decode(address: number, length: number, expected: number): number;
}
