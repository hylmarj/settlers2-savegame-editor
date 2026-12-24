import { encodeFixture } from './encodeFixture';

// Five occupied flags, no roads. These positions are computed independently
// of the production decoder to catch mistakes in the DOS table walk.
const flags = 18;
const tables = flags + 5 * 38 + 8;
const goods = tables + 34;
const order = tables + 3 * 34 + 9 + 18;
const structures = order + 12 + 2 + 34;
const inventories = structures + 6 * 28 + 34;
const garrisons = inventories + 141 + 3 * 34 + 259 + 31;

/** Absolute body addresses for independent table mutations and export checks. */
export const goldMilitaryLayout = {
  flags,
  goods,
  order,
  structures,
  inventories,
  garrisons,
} as const;

/**
 * Construct four completed posts and one headquarters. The fortress was
 * captured, so its original owner differs from the garrison and flag. One
 * free garrison slot separates the barracks from the guardhouse.
 * @returns Fresh transport bytes for Jest and Playwright, without private save data.
 */
export function goldMilitaryFixture() {
  const base = encodeFixture({
    flags: [
      [11, 10, 0],
      [0, 0, 0],
      [22, 21, 1],
      [42, 40, 0],
      [57, 45, 0],
    ],
    roads: [],
    structureCount: 6,
    inventoryCount: 1,
    storage: [[0, 3, 24, 0, 0, 12, 22, 34, 22, 0]],
  });
  const bytes = new Uint8Array(base.length + 4 * 13);
  bytes.set(base.subarray(0, garrisons));
  bytes.set(base.subarray(garrisons + 13), garrisons + 5 * 13);
  const fields = new DataView(bytes.buffer);
  fields.setUint32(structures - 34 + 16, 5, true);
  fields.setUint32(garrisons - 34, 5, true);
  fields.setUint32(garrisons - 34 + 16, 4, true);
  fields.setUint32(garrisons - 4, 5 * 13, true);

  // The barracks has one coin ordered but none inside.
  fields.setUint32(order - 34 + 16, 1, true);
  fields.setUint32(order - 34 + 20, 1, true);
  bytes.set([1, 0, 7, 1, 255, 15, 255, 255, 255, 255, 0, 0], order);
  bytes.set([4, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 2], garrisons);
  bytes.fill(255, garrisons + 13, garrisons + 26);
  bytes.set([1, 0, 2, 0, 1, 0, 3, 1, 1, 1, 0, 0, 3], garrisons + 26);
  bytes.set([5, 0, 1, 0, 0, 0, 4, 0, 1, 0, 2, 1, 6], garrisons + 39);
  bytes.set([2, 0, 2, 0, 0, 1, 7, 1, 2, 1, 1, 2, 9], garrisons + 52);

  // Structure, kind, entrance, original owner, orders, flags, packed coins, slot.
  for (const [id, type, flag, owner, count, state, coins, slot] of [
    [4, 25, 1, 0, 1, 1, 0x10, 0],
    [1, 26, 2, 1, 0, 5, 0x01, 2],
    [5, 27, 3, 0, 0, 5, 0x02, 3],
    [2, 28, 4, 1, 0, 1, 0x03, 4],
  ] as const) {
    const at = structures + 28 * id;
    bytes.set([type, flag, 0, owner, count, 9, 0, 0x14, state], at);
    bytes[at + 16] = coins;
    fields.setUint16(at + 20, slot, true);
  }
  // The aggregate includes stock outside the posts. Use different totals
  // for the two players to expose an accidental credit to the old owner.
  for (const owner of [0, 1]) {
    const player = bytes.length - 82578 + owner * 10053;
    fields.setUint16(player + 226, 10 + owner, true);
    fields.setUint16(player + 258, 100 + owner, true);
    for (let i = 0; i < 5; i++) fields.setUint16(player + 304 + 2 * i, 12 + i + owner, true);
    fields.setUint16(player + 320, 200 + owner, true);
  }
  return { bytes };
}

/**
 * Corrupt a complete post table while leaving every storage link intact.
 * The first two cases mirror changes to the occupied count and first
 * capacity byte in a real Gold save without depending on its offsets.
 * @param fault - Mismatched occupancy, one impossible capacity or all capacities invalid.
 * @returns Fresh bytes with the original military records still in place.
 */
export function goldMilitaryImportFixture(fault: 'count' | 'capacity' | 'all'): Uint8Array {
  const { bytes } = goldMilitaryFixture();
  if (fault === 'count') bytes[garrisons - 34 + 16] = 3;
  else {
    const slots = fault === 'all' ? [0, 2, 3, 4] : [0];
    for (const slot of slots) bytes[garrisons + slot * 13 + 12] = 10;
  }
  return bytes;
}

/**
 * Expand a DOS table without altering its occupancy or any following tables.
 * @param body - First byte of the table's body.
 * @param capacity - New allocation in slots.
 * @returns An independently resized file with each new slot marked free.
 */
export function expandGoldTable(body: number, capacity: number): Uint8Array {
  const { bytes } = goldMilitaryFixture();
  const header = new DataView(bytes.buffer);
  const oldLength = header.getUint32(body - 4, true);
  const stride = header.getUint32(body - 34 + 12, true);
  const length = capacity * stride;
  header.setUint32(body - 34, capacity, true);
  header.setUint32(body - 30, capacity, true);
  header.setUint32(body - 4, length, true);
  const expanded = new Uint8Array(bytes.length + length - oldLength);
  expanded.set(bytes.subarray(0, body + oldLength));
  expanded.fill(255, body + oldLength, body + length);
  expanded.set(bytes.subarray(body + oldLength), body + length);
  return expanded;
}

/**
 * Put the dispatched coin and a reinforcement at the watchtower entrance.
 * The garrison claims two places although only one soldier has a matching
 * request. The DOS staffing routine still honors both claims. Rebuilding
 * this count from the visible order slots would offer a fifth resident.
 * @returns A fresh four-post fixture with one extra 12-byte order slot.
 */
function towerWithClaims(): Uint8Array {
  const bytes = expandGoldTable(order, 2);
  const view = new DataView(bytes.buffer);
  const people = goods + 9 + 34;
  const barracks = structures + 12 + 4 * 28;
  const tower = structures + 12 + 5 * 28;
  const roster = garrisons + 12 + 3 * 13;

  // Move the barracks request to flag three. The coin has already been
  // dispatched and remains on the road even if deliveries are switched off.
  bytes[barracks + 4] = 0;
  bytes[barracks + 16] = 0;
  bytes[tower + 4] = 1;
  bytes[tower + 8] = 1;
  bytes[tower + 16] = 0x10;
  bytes[roster + 5] = 2;
  bytes.set([3, 0, 61, 3, 255, 15, 0, 0, 255, 255, 0, 0], order);
  bytes.set([3, 0, 40, 3, 0, 22, 0, 0, 255, 255, 0, 0], order + 12);
  view.setUint32(order - 34 + 16, 2, true);
  view.setUint32(order - 34 + 20, 2, true);
  view.setUint32(order - 34 + 24, 1, true);

  // Goods slot zero points back to order zero. The first flag has a
  // one-element goods list. A private leaving HQ holds order one.
  bytes.set([15, 4, 0, 0, 0, 0, 0, 255, 255], goods);
  bytes[flags + 2 + 32] = 1;
  bytes.set([0x78, 22, 10, 0, 9, 0, 0xcf, 0, 0, 255, 255, 0xcf, 3, 1, 0, 0xcf, 0xcf, 0xcf], people);
  for (const body of [goods, people]) {
    view.setUint32(body - 34 + 16, 1, true);
    view.setUint32(body - 34 + 20, 1, true);
  }
  return bytes;
}

/**
 * Supply both sides of the watchtower capacity regression. The reference
 * download changes one corporal to a private, fills any remaining beds with
 * generals, stocks all free coin slots and leaves future deliveries off.
 * @param claimed - Include two claimed beds and a dispatched coin.
 * @returns Fresh source bytes and an independent, byte-exact expected export.
 */
export function goldWatchtowerFixture(claimed: boolean) {
  const bytes = claimed ? towerWithClaims() : goldMilitaryFixture().bytes;
  const expected = Buffer.from(bytes);
  const shift = claimed ? 12 : 0;
  const tower = structures + shift + 5 * 28;
  const owner = bytes.length - 82578;
  expected[tower + 8] = 5;
  expected[tower + 16] = claimed ? 0x13 : 4;
  expected.set(claimed ? [4, 1, 0, 0, 2, 1] : [6, 1, 0, 0, 2, 3], garrisons + shift + 3 * 13 + 6);
  expected.writeUInt16LE(claimed ? 13 : 12, owner + 226);
  expected.writeUInt16LE(claimed ? 103 : 102, owner + 258);
  expected.writeUInt16LE(13, owner + 304);
  expected.writeUInt16LE(12, owner + 306);
  if (!claimed) {
    expected.writeUInt16LE(18, owner + 312);
    expected.writeUInt16LE(202, owner + 320);
  }
  return { bytes, expected };
}
