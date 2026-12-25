import { rttrFixture } from './rttr';

/** Encode an unsigned word in the engine's network order.
 * @param value - Object ID or aggregate count.
 * @returns Four bytes independent of the production writer.
 */
function word(value: number) {
  const result = Buffer.alloc(4);
  result.writeUInt32BE(value);
  return result;
}

/** Assemble a post and one passive private by absolute offsets. The two
 * definitions each have their own checksum, unrelated to container compression.
 * @param modern - Whether rank limits and armor fields are present.
 * @param index - Position in the four building types supported by the game.
 * @returns One complete map object definition including the type tag.
 */
function post(modern: boolean, index: number) {
  const id = 21 + index;
  const x = 3 + index;
  const owner = Number(index >= 2);
  const common = Buffer.alloc(modern ? 60 : 64);
  common.writeUInt32BE(id);
  common.writeUInt16BE(3, 4);
  common[6] = 6;
  common.writeUInt16BE(x, 7);
  common.writeUInt16BE(1, 9);
  common[11] = owner;
  common[36] = [1, 2, 4, 9][index]!;
  const military = Buffer.alloc(21);
  military[4] = index;
  military[20] = 1;
  const soldier = Buffer.alloc(modern ? 48 : 47);
  soldier.writeUInt32BE(id + 10);
  soldier[4] = 9;
  soldier.writeUInt16BE(x, 5);
  soldier.writeUInt16BE(1, 7);
  soldier[9] = 1;
  soldier[24] = 3;
  soldier[25] = 21;
  soldier[26] = owner;
  soldier.writeUInt32BE(id, soldier.length - 11);
  soldier[soldier.length - 7] = 3;
  soldier.writeUInt16BE(65535 ^ 12 ^ (id + 10), soldier.length - 2);
  const tail = Buffer.alloc(modern ? 19 : 3);
  if (modern) tail.fill([2, 3, 6, 9][index]!, 1, 6);
  tail.writeUInt16BE(65535 ^ 3 ^ id, tail.length - 2);
  return Buffer.concat([common, military, soldier, tail]);
}

/** Attach four military posts at (3,1) through (6,1) without altering any
 * storage building. IDs 21 and 22 belong to Kai, 23 and 24 belong to Ada.
 * @param options - Snapshot version, compression, Leather Economy and optional second HQ for the human player.
 * @returns Independent envelope, uncompressed data and the four post offsets.
 */
export function militaryFixture(
  options: {
    version?: 9 | 14 | 15;
    packed?: boolean;
    leather?: boolean;
    secondHeadquarters?: boolean;
  } = {},
) {
  const modern = options.version !== 9;
  const fixture = rttrFixture({ packed: false, ...options });
  let raw = Buffer.from(fixture.raw);
  raw.writeUInt32BE(raw.readUInt32BE(8) + 8, 8);
  raw.writeUInt32BE(34, 26);
  // The site register and road register bracket the military register.
  const after = 46 * fixture.goods + 1 + (modern ? 38 : 32) + fixture.goods + 32 + 8 + 4 + 2;
  for (const owner of [1, 0]) {
    const at = fixture.totals[owner]! - after;
    const first = 21 + owner * 2;
    raw = Buffer.concat([
      raw.subarray(0, at),
      Buffer.of(2),
      word(first),
      word(first + 1),
      raw.subarray(at + 1),
    ]);
  }
  // A flag occupies tile 10. The next four tiles had null pointers.
  const flag = raw.indexOf(Buffer.from('00000007002e0200020001', 'hex'));
  let at = flag + 72 + 7 + 19;
  const offsets: number[] = [];
  for (let index = 0; index < 4; index++) {
    offsets.push(at + (modern ? 60 : 64));
    const building = post(modern, index);
    raw = Buffer.concat([raw.subarray(0, at), building, raw.subarray(at + 4)]);
    at += building.length + 7 + 19;
  }
  return { bytes: fixture.encode(raw), raw, offsets, encode: fixture.encode };
}

/** Change one wire field before the reader sees the barracks.
 * @param offset - Byte offset relative to the barracks' military header.
 * @param value - Independent replacement byte.
 * @param leather - Whether the lobby enables Leather Economy.
 * @returns An uncompressed save with the requested field mutation.
 */
export function alterBarracks(offset: number, value: number, leather = true) {
  const { raw, offsets, encode } = militaryFixture({ leather });
  raw[offsets[0]! + offset] = value;
  return encode(raw);
}

/** Place an ordered suit on its way from object 1 to guardhouse 22. The
 * shipment is a full ware definition, not an integer representing a count.
 * @returns A modern uncompressed SAV with only one free armor slot at post 22.
 */
export function armorDelivery() {
  const { raw, offsets, encode } = militaryFixture();
  const header = offsets[1]!;
  const at = header + 85;
  const ware = Buffer.from('000000230603000000012700000016000400010000', 'hex');
  ware.writeUInt16BE(65535 ^ 57 ^ 35, 19);
  raw[header + 76] = 1;
  raw.writeUInt32BE(raw.readUInt32BE(8) + 1, 8);
  raw.writeUInt32BE(35, 26);
  return encode(Buffer.concat([raw.subarray(0, at), Buffer.of(1), ware, raw.subarray(at + 1)]));
}
