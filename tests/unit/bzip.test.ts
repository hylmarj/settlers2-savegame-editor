import { describe, expect, it, jest } from '@jest/globals';
import { compress, decompress, MAX_PAYLOAD_BYTES } from '../../src/rttr/bzip';
import binary from '../../third-party/bzip2/module';

// Bytes from Python bz2.compress(b'Return to the Roots\0\xff', compresslevel=9).
const raw = Buffer.from('Return to the Roots\x00\xff', 'latin1');
const packed = Buffer.from(
  'QlpoOTFBWSZTWVJT28EAAAJTgMAAQAAQAAJBngAAAKAAMQNA0CmajZGi8S6SzIksVwWHou5IpwoSCkp7eCA=',
  'base64',
);

/**
 * Flip one bit without changing the common fixture or its byte count.
 * @param offset - Position in the compressed member.
 * @returns A private array with a single damaged byte.
 */
function corrupt(offset: number): Uint8Array {
  const damaged = Uint8Array.from(packed);
  damaged[offset] = damaged[offset]! ^ 1;
  return damaged;
}

describe('Offline bzip2 codec', () => {
  it('runs without host imports or external memory', () => {
    const module = new WebAssembly.Module(Buffer.from(binary, 'base64'));
    expect(WebAssembly.Module.imports(module)).toEqual([]);
  });

  it('matches an independent level 9 reference byte for byte', () => {
    expect(Buffer.from(compress(raw))).toEqual(packed);
  });

  it.each([1, 9])('reads a level %i stream from an unaligned subarray', (level) => {
    const envelope = Buffer.concat([Buffer.of(1), packed, Buffer.of(2)]);
    const member = envelope.subarray(1, -1);
    // This small block fits both advertised block sizes.
    member[3] = 48 + level;
    const before = Buffer.from(envelope);
    const decoded = decompress(member, raw.length);
    expect(Buffer.from(decoded)).toEqual(raw);
    decoded.fill(0);
    expect(envelope).toEqual(before);
  });

  it.each([
    { name: 'empty stream', size: 0 },
    { name: 'single byte', size: 1 },
    { name: 'multiple blocks', size: 920_000 },
  ])('round-trips a $name', ({ size }) => {
    const bytes = Uint8Array.from({ length: size }, (_, i) => (i * 13 + (i >>> 5)) % 251);
    const result = decompress(compress(bytes), size);
    expect(Buffer.from(result).equals(bytes)).toBe(true);
  });

  it.each([
    { name: 'an empty input', data: Buffer.of() },
    { name: 'a damaged signature', data: corrupt(0) },
    { name: 'a bad block CRC', data: corrupt(10) },
    { name: 'a bad stream CRC', data: corrupt(packed.length - 2) },
    { name: 'a missing footer byte', data: packed.subarray(0, -1) },
    { name: 'trailing garbage', data: Buffer.concat([packed, Buffer.of(0)]) },
    { name: 'a second member', data: Buffer.concat([packed, packed]) },
  ])('rejects $name', ({ data }) => {
    expect(() => decompress(data, raw.length)).toThrow(RangeError);
  });

  it.each([raw.length - 1, raw.length + 1, -1, 0.1, NaN, Infinity, MAX_PAYLOAD_BYTES + 1])(
    'rejects a declared raw length of %s',
    (size) => {
      expect(() => decompress(packed, size)).toThrow(RangeError);
    },
  );

  it('refuses oversized payloads before creating codec memory', () => {
    const tooLarge = new Uint8Array(MAX_PAYLOAD_BYTES + Math.ceil(MAX_PAYLOAD_BYTES / 100) + 601);
    const instantiate = jest.spyOn(WebAssembly, 'Instance');
    expect(() => compress(tooLarge)).toThrow(RangeError);
    expect(() => decompress(tooLarge, 1)).toThrow(RangeError);
    expect(instantiate).not.toHaveBeenCalled();
  });

  it('fails before writing into unallocated memory', () => {
    jest.spyOn(WebAssembly, 'Instance').mockImplementationOnce(() => ({
      exports: { malloc: () => 0 },
    }));
    expect(() => compress(raw)).toThrow(RangeError);
  });
});
