import { encodeFixture } from './encodeFixture';

/**
 * Two headquarters for player zero use inventory slots 0 and 2, pointing
 * to structures 3 and 0 respectively. Inventory 1 is free. The guardhouse
 * shares its structure number with the second inventory so an address mix-up
 * between the two maps changes the wrong bytes.
 * @returns A fresh Gold save and independent offsets for export comparisons.
 */
export function goldHeadquartersFixture() {
  const bytes = encodeFixture({
    flags: [
      [18, 19, 0],
      [66, 51, 0],
      [46, 37, 0],
    ],
    roads: [],
    structureCount: 4,
    inventoryCount: 3,
    storage: [
      [0, 3, 24, 0, 0, 12, 22, 34, 20, 0],
      [2, 0, 24, 0, 1, 15, 25, 35, 18, 1],
    ],
  });
  const tables = 18 + 3 * 38 + 8;
  const structures = tables + 4 * 34 + 9 + 18 + 12 + 2;
  const inventories = structures + 4 * 28 + 34;
  const garrison = inventories + 3 * 141 + 3 * 34 + 259 + 31;
  const guardhouse = structures + 2 * 28;
  const player = bytes.length - 82578;
  const view = new DataView(bytes.buffer);
  // The only request slot is free. Zero would denote a request for flag 0.
  view.setUint16(structures - 34 - 2 - 12, 0xffff, true);
  view.setUint32(structures - 34 + 16, 3, true);
  view.setUint32(garrison - 34 + 16, 1, true);
  bytes.set([26, 2, 0, 0, 0, 9, 0, 0x14, 5], guardhouse);
  bytes.set([2, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 3], garrison);
  view.setUint16(player + 226, 4, true);
  view.setUint16(player + 258, 240, true);
  view.setUint16(player + 304, 39, true);
  view.setUint16(player + 312, 1, true);
  view.setUint16(player + 320, 80, true);
  return { bytes, structures, inventories, guardhouse, garrison, player };
}

/**
 * Reproduce the first guard check of a DOS position with two headquarters.
 * Inventory 0 has one private on guard. Inventory 2 needs two more corporals
 * and one general. Other slots and the neighbouring guardhouse must survive.
 * @returns Fresh bytes and independently located structures and inventories.
 */
export function reserveFixture() {
  const sample = goldHeadquartersFixture();
  const first = sample.structures + 3 * 28 + 20;
  const second = sample.structures + 20;
  sample.bytes.set([0x11, 0x10, 0x10, 0x10, 0x10], first);
  sample.bytes.set([0, 0x31, 0x11, 0xff, 0x10], second);
  return { ...sample, first, second };
}
