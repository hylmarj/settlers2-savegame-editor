import binary from '../../third-party/bzip2/module';
import type { BzipExports } from './BzipExports';

/** Maximum uncompressed game state accepted by the editor, in bytes. */
export const MAX_PAYLOAD_BYTES = 32 * 1024 * 1024;

// Cache the compiled instructions only. Gold saves never instantiate WebAssembly.
let codec: WebAssembly.Module | undefined;

/**
 * Use the output buffer bound specified by libbzip2, including its fixed overhead.
 * @param size - Uncompressed byte count.
 * @returns Bytes sufficient for a stream even when compression increases its size.
 */
function compressedBound(size: number): number {
  return size + Math.ceil(size / 100) + 600;
}

/**
 * Run one stream in a fresh arena with no host imports. Allocations can grow
 * WebAssembly memory and detach old views. Read the output through a fresh view
 * and copy it before the instance is discarded.
 * @param operation - Entry point of the in-memory codec.
 * @param input - Exact input view, possibly a subarray of a larger save.
 * @param capacity - Size reserved for the result, validated by the caller.
 * @returns Owned output bytes with no references to the original save or the arena.
 * @throws RangeError if the stream fails validation or the codec cannot run.
 */
function transform(
  operation: 'encode' | 'decode',
  input: Uint8Array,
  capacity: number,
): Uint8Array {
  try {
    codec ??= new WebAssembly.Module(Uint8Array.from(atob(binary), (char) => char.charCodeAt(0)));
    const engine = new WebAssembly.Instance(codec).exports as BzipExports;
    const start = engine.malloc(input.byteLength + capacity);
    if (!start) throw new RangeError('Cannot allocate bzip2 buffers');
    new Uint8Array(engine.memory.buffer, start, input.byteLength).set(input);
    const written = engine[operation](start, input.byteLength, capacity);
    if (written < 0) throw new RangeError('Invalid bzip2 stream');
    return new Uint8Array(engine.memory.buffer, start + input.byteLength, written).slice();
  } catch (cause) {
    throw new RangeError('Unable to ' + operation + ' the bzip2 payload', { cause });
  }
}

/**
 * Write a single level 9 bzip2 stream, compatible with the RttR save writer.
 * @param input - Complete serialized game state without its SAV envelope.
 * @returns Compressed data ready for the length-prefixed payload field.
 * @throws RangeError if the payload exceeds 32 MiB or compression fails.
 */
export function compress(input: Uint8Array): Uint8Array {
  if (input.byteLength > MAX_PAYLOAD_BYTES) throw new RangeError('Oversized game state');
  return transform('encode', input, compressedBound(input.byteLength));
}

/**
 * Require one complete bzip2 member with exactly the declared output length.
 * Bound both allocations before handing any length to the codec.
 * @param input - Compressed bytes from the SAV envelope.
 * @param expectedSize - Uncompressed byte count read from the same envelope.
 * @returns Verified game state without the envelope.
 * @throws RangeError for invalid sizes, extra data, corrupt streams or codec failures.
 * @example
 * const state = decompress(compress(bytes), bytes.byteLength);
 */
export function decompress(input: Uint8Array, expectedSize: number): Uint8Array {
  if (
    !Number.isInteger(expectedSize) ||
    expectedSize < 0 ||
    expectedSize > MAX_PAYLOAD_BYTES ||
    input.byteLength > compressedBound(MAX_PAYLOAD_BYTES)
  ) {
    throw new RangeError('Invalid bzip2 payload size');
  }
  return transform('decode', input, expectedSize);
}
