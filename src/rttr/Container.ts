import { SaveError } from '../core/SaveError';
import { Cursor, requireData } from './Cursor';
import { compress, decompress, MAX_PAYLOAD_BYTES } from './bzip';

const signature = [82, 84, 84, 82, 83, 86];
/** Check the six magic bytes, independently of any file extension.
 * @param bytes - Complete file or its prefix.
 * @returns Whether this is an RttR candidate.
 */
export function isRttr(bytes: Uint8Array) {
  return signature.every((byte, i) => bytes[i] === byte);
}

// PlayerState is serialized as Free, Occupied, Locked or AI. Only AI has extra settings.
const controllerByState = [null, 'human', null, 'computer'] as const;

/** Read the lobby slots, keeping empty seats so that owner indices never shift.
 * @param data - Exact player block from the outer file.
 * @param portraits - Containers 4.1 and later store a portrait index.
 * @returns Slot descriptions in the order used by the world.
 */
function players(data: Uint8Array, portraits: boolean) {
  const r = new Cursor(data);
  const size = r.byte();
  requireData(size > 0 && size <= 8);
  const slots = [];
  for (let i = 0; i < size; i++) {
    const state = r.byte();
    const controller = controllerByState[state];
    requireData(controller !== undefined);
    if (controller === 'computer') r.skip(2);
    let name = '';
    if (controller) {
      name = new TextDecoder().decode(r.take(r.int())).slice(0, 128);
      r.skip(portraits ? 10 : 6);
    }
    slots.push({ state, name, controller });
  }
  r.finish();
  return slots;
}
/** Read settings that affect the layout and available inventory fields.
 * @param data - Exact game settings block.
 * @returns Economy mode, the military rank ceiling and the two optional production chains.
 */
function options(data: Uint8Array) {
  const r = new Cursor(data);
  r.skip(1);
  const economy = r.byte() === 3;
  r.skip(5);
  const size = r.int();
  const active = new Set<number>();
  let maxRank = 4;
  for (let i = 0; i < size; i++) {
    const id = r.int();
    const value = r.int();
    if (value) active.add(id);
    if (id === 0x00900000) maxRank = 4 - value;
  }
  r.finish();
  return { economy, maxRank, wine: active.has(0x1000000), leather: active.has(0x1000001) };
}
/** A version 4 SAV envelope. The header stays opaque to the writer. */
export class Container {
  readonly frame: number;
  readonly slots;
  readonly options;
  readonly raw: Uint8Array;
  private readonly prefix: Uint8Array;
  private readonly compressed: boolean;
  /** Extract one bounded snapshot. Never search for a compression marker inside opaque blocks.
   * @param source - Owned SAV bytes including headers.
   * @throws SaveError for unknown versions, lengths or damaged streams.
   */
  constructor(source: Uint8Array) {
    const r = new Cursor(source, true);
    if (!isRttr(r.take(6)) || r.byte() !== 4) throw new SaveError('format');
    const minor = r.byte();
    if (minor > 1) throw new SaveError('format');
    r.skip(16);
    r.skip(r.byte());
    const names = r.int();
    requireData(names <= 8);
    for (let i = 0; i < names; i++) r.skip(r.byte());
    this.frame = r.int();
    this.slots = players(r.take(r.int()), minor === 1);
    this.options = options(r.take(r.int()));
    const marker = r.int();
    this.compressed = marker === 1;
    if (this.compressed) {
      const length = r.int();
      const size = r.int();
      this.prefix = source.subarray(0, r.position);
      const packed = r.take(size);
      try {
        this.raw = decompress(packed, length);
      } catch {
        throw new SaveError('inconsistent');
      }
    } else {
      requireData(marker <= MAX_PAYLOAD_BYTES);
      this.prefix = source.subarray(0, r.position);
      this.raw = r.take(marker);
    }
    r.finish();
  }
  /** Preserve the exact header and the input compression mode.
   * @param raw - Validated snapshot, including any new figures and events.
   * @returns A newly allocated SAV file.
   */
  encode(raw: Uint8Array) {
    const data = this.compressed ? compress(raw) : raw;
    const output = new Uint8Array(this.prefix.length + data.length);
    output.set(this.prefix);
    const view = new DataView(output.buffer);
    view.setUint32(this.prefix.length - 4, data.length, true);
    if (this.compressed) view.setUint32(this.prefix.length - 8, raw.length, true);
    output.set(data, this.prefix.length);
    return output;
  }
}
