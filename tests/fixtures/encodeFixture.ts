import type { FixturePlan } from './FixturePlan';

/**
 * Write an array header using genuine field widths and an unaligned length.
 * @param view - Data window of a new synthetic file.
 * @param start - Absolute offset of the header.
 * @param stride - Byte width of one record.
 * @param capacity - Number of allocated records including free slots.
 * @param used - Number of active records.
 * @returns Absolute offset of the first byte following the table.
 */
function table(view: DataView, start: number, stride: number, capacity = 1, used = 0): number {
  view.setUint32(start, capacity, true);
  view.setUint32(start + 4, capacity + 10, true);
  view.setUint32(start + 8, 1, true);
  view.setUint32(start + 12, stride, true);
  view.setUint32(start + 16, used, true);
  view.setUint16(start + 28, 1, true);
  view.setUint32(start + 30, capacity * stride, true);
  return start + 34 + capacity * stride;
}

/**
 * Write the network, including both empty and populated road paths.
 * @param view - Data window with a zero-filled header.
 * @param plan - Flags and roads in record order, including holes.
 * @returns Nothing. This initializes the start of the fixture in place.
 */
function writeNetwork(view: DataView, plan: FixturePlan): void {
  const { flags, roads } = plan;
  [11100, 96, 80, flags.length, roads.length, 1000, flags.filter(Boolean).length, 2, 6].forEach(
    (value, i) => view.setUint16(i * 2, value, true),
  );
  let p = 18;
  for (const entry of flags) {
    if (!entry) {
      p += 2;
      continue;
    }
    const [x, y, owner] = entry;
    view.setUint16(p, 1, true);
    view.setUint16(p + 4, x, true);
    view.setUint16(p + 6, y, true);
    view.setUint8(p + 35, owner);
    p += 38;
  }
  view.setUint16(p, roads.length, true);
  view.setUint16(p + 2, roads.filter(Boolean).length, true);
  p += 8;
  for (const entry of roads) {
    if (!entry) {
      p += 2;
      continue;
    }
    const [a, b, path] = entry;
    view.setUint16(p, 1, true);
    view.setUint16(p + 4, a, true);
    view.setUint16(p + 6, b, true);
    view.setUint16(p + 14, path.length, true);
    p += 16;
    for (const [x, y] of path) {
      view.setUint16(p, x, true);
      view.setUint16(p + 2, y, true);
      p += 4;
    }
  }
}

/**
 * Populate the two linked tables and add canaries for accidental overwrites.
 * @param view - The fixture data window, including all table bodies.
 * @param plan - Linked storage records to install.
 * @param structures - First byte of the building table body.
 * @param inventories - First byte of the inventory table body.
 * @returns Nothing. Empty slots retain the game sentinel even when dirty.
 */
function writeBuildings(
  view: DataView,
  plan: FixturePlan,
  structures: number,
  inventories: number,
): void {
  const data = new Uint8Array(view.buffer);
  for (let id = 0; id < plan.inventoryCount; id++)
    view.setUint16(inventories + 141 * id + 138, 65535, true);
  for (const [
    id,
    bid,
    kind,
    owner,
    flag,
    logs,
    boards,
    stones,
    privates,
    generals,
  ] of plan.storage) {
    const building = structures + 28 * bid;
    view.setUint8(building, kind);
    view.setUint16(building + 1, flag, true);
    view.setUint8(building + 3, owner);
    view.setUint16(building + 16, id, true);
    const stock = inventories + 141 * id;
    view.setUint16(stock, logs, true);
    view.setUint16(stock + 2, boards, true);
    view.setUint16(stock + 4, stones, true);
    view.setUint16(stock + 106, privates, true);
    view.setUint16(stock + 114, generals, true);
    view.setUint16(stock + 138, bid, true);
    // Match the sample settlement without deriving offsets from the codec.
    if (id === 0 && kind === 24) {
      view.setUint16(stock + 62, 31, true);
      view.setUint16(stock + 100, 4, true);
      view.setUint16(stock + 116, 2, true);
      view.setUint16(stock + 120, 8, true);
    }
    data.fill(0x39, stock + 122, stock + 138);
  }
  data.fill(0xcd, data.length - 128);
}

/**
 * Encode valid table headers and record boundaries for a synthetic transport file.
 * Mutation tests keep independent layout constants so a wrong address here is visible.
 * @param plan - Network and inventory contents for this scenario.
 * @returns A fresh file with space for all opaque sections and a marked tail.
 */
export function encodeFixture(plan: FixturePlan): Uint8Array {
  const flagBytes = plan.flags.reduce((size, flag) => size + (flag ? 38 : 2), 0);
  const roadBytes = plan.roads.reduce(
    (size, road) => size + (road ? 16 + 4 * road[2].length : 2),
    0,
  );
  const tables = 18 + flagBytes + 8 + roadBytes;
  const structures = tables + 3 * 34 + 9 + 18 + 12 + 2 + 34;
  const inventories = structures + plan.structureCount * 28 + 34;
  const tail = 7 * 34 + 259 + 31 + 13 + 36 + 8929 + 12 + 170 + 4 + 82578;
  const data = new Uint8Array(inventories + plan.inventoryCount * 141 + tail);
  const view = new DataView(data.buffer);
  writeNetwork(view, plan);
  let p = tables;
  for (const stride of [9, 18, 12]) p = table(view, p, stride);
  p = table(view, p + 2, 28, plan.structureCount, plan.storage.length);
  p = table(view, p, 141, plan.inventoryCount, plan.storage.length);
  for (const stride of [259, 31, 13, 36]) {
    p = table(view, p, stride);
    // In a garrison slot, structure zero is a live reference. A free slot
    // starts with 0xffff even when the header reports zero occupied slots.
    if (stride === 13) view.setUint16(p - stride, 0xffff, true);
  }
  p += 8929;
  for (const stride of [12, 170, 4]) p = table(view, p, stride);
  writeBuildings(view, plan, structures, inventories);
  return data;
}
