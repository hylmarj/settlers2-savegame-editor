/**
 * Generate one of the independent DOS 1.51 layouts from the 1.1.0 audit.
 * Keep the order of random draws stable so a seed reproduces the same bytes,
 * including unused slots and the opaque fields between goods and ranks.
 * @param seed - Nonnegative case number from the test name.
 * @param capacity - Optional inventory allocation, up to 201 for the rejection case.
 * @param occupied - Optional number of active inventories, from one to the capacity.
 * @returns File bytes, expected storage links and byte positions for targeted damage.
 * @example const full = createCorpusSave(0, 200, 200);
 */
export function createCorpusSave(seed: number, capacity?: number, occupied?: number) {
  let state = (seed + 1) * 991;

  /**
   * Advance the local xorshift sequence without changing Math.random.
   * @param bound - Exclusive positive upper bound.
   * @returns A reproducible integer from zero up to the bound.
   */
  function draw(bound: number): number {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return Math.floor(((state >>> 0) * bound) / 2 ** 32);
  }

  /**
   * Assign unrelated physical indices to flags, buildings and inventories.
   * @param length - Number of available slots in this table.
   * @returns A permutation of the zero-based slot indices.
   */
  function shuffled(length: number): number[] {
    const ids = Array.from({ length }, (_, i) => i);
    for (let i = length - 1; i > 0; i--) {
      const j = draw(i + 1);
      [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    }
    return ids;
  }

  const slots = capacity ?? 1 + draw(200);
  const used = occupied ?? 1 + draw(slots);
  const flags = used + draw(25);
  const structures = used + draw(275);
  const active = shuffled(slots)
    .slice(0, used)
    .sort((a, b) => a - b);
  const flagIds = shuffled(flags);
  const buildingIds = shuffled(structures);
  const roadCount = draw(50);
  const occupiedRoads = draw(roadCount + 1);
  const rows = active.map((id, i) => ({
    id,
    buildingId: buildingIds[i]!,
    flagId: flagIds[i]!,
    owner: (i + seed) % 8,
    kind: i < 8 ? 24 : i % 7 ? 22 : 23,
    x: (i % 16) * 8,
    y: Math.floor(i / 16) * 8 + (i % 2),
    flagStart: 0,
    start: 0,
  }));

  // Even the largest allowed table sizes above consume less than 200 KiB.
  const data = Buffer.alloc(200 * 1024);
  let cursor = 0;

  /**
   * Write a contiguous sequence of unsigned 16-bit fields.
   * @param values - Words in DOS record order.
   * @returns Nothing. Advances the cursor by two bytes per word.
   */
  function words(...values: number[]): void {
    for (const value of values) cursor = data.writeUInt16LE(value, cursor);
  }

  /**
   * Reserve a record array prefixed by its 34-byte descriptor.
   * @param stride - Length in bytes of one record.
   * @param count - Number of allocated slots, including holes.
   * @param live - Number of occupied slots.
   * @returns Offset of the first record in the array.
   */
  function table(stride: number, count = 1 + draw(27), live = 0): number {
    data.writeUInt32LE(count, cursor);
    data.writeUInt32LE(count + draw(31), cursor + 4);
    data.writeUInt32LE(1, cursor + 8);
    data.writeUInt32LE(stride, cursor + 12);
    data.writeUInt32LE(live, cursor + 16);
    data.writeUInt16LE(1, cursor + 28);
    data.writeUInt32LE(stride * count, cursor + 30);
    const start = cursor + 34;
    cursor = start + stride * count;
    return start;
  }

  words(11100, 128, 112, flags, roadCount, 1000, used, 2, 6);
  const byFlag = new Map(rows.map((row) => [row.flagId, row]));
  for (let id = 0; id < flags; id++) {
    const row = byFlag.get(id);
    if (!row) {
      words(0);
      continue;
    }
    row.flagStart = cursor;
    data.writeUInt16LE(1, cursor);
    data.writeUInt16LE(row.x, cursor + 4);
    data.writeUInt16LE(row.y, cursor + 6);
    data[cursor + 35] = row.owner;
    cursor += 38;
  }
  words(roadCount, occupiedRoads, 0, 0);
  for (let id = 0; id < occupiedRoads; id++) {
    const from = rows[draw(used)]!;
    const to = rows.find((row) => row.owner === from.owner && row !== from) ?? from;
    const steps = draw(11);
    words(1, 0, from.flagId, to.flagId, 0, 0, 0, steps);
    for (let step = 0; step < steps; step++) words(draw(128), draw(112));
  }
  for (let id = occupiedRoads; id < roadCount; id++) words(0);

  for (const stride of [9, 18, 12]) table(stride);
  words(draw(65536));
  const buildings = table(28, structures, used);
  const inventories = table(141, slots, used);
  data.fill(0xff, inventories, cursor);
  for (const row of rows) {
    const at = buildings + row.buildingId * 28;
    data[at] = row.kind;
    data.writeUInt16LE(row.flagId, at + 1);
    data[at + 3] = row.owner;
    data.writeUInt16LE(row.id, at + 16);
    row.start = inventories + 141 * row.id;
    for (let i = 0; i < 141; i++) data[row.start + i] = draw(256);
    data.writeUInt16LE(row.buildingId, row.start + 138);
  }
  for (const stride of [259, 31, 13, 36]) table(stride);
  cursor += 8929;
  for (const stride of [12, 170, 4]) table(stride);
  data.fill(0x5a, cursor, cursor + 82578);
  cursor += 82578 + draw(89);
  return { bytes: data.subarray(0, cursor), rows, buildings };
}
