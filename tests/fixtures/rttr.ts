import { compress } from '../../src/rttr/bzip';

/** Reserve space for omitted state.
 * @param length - Number of bytes in the region.
 * @returns A fresh zero-filled buffer.
 */
const zero = (length: number) => Buffer.alloc(length);
/** Encode a flag or short count.
 * @param n - Byte value.
 * @returns A single byte.
 */
const byte = (n: number) => Buffer.from([n]);
/** Encode a coordinate, type or object checksum.
 * @param n - Unsigned 16-bit value.
 * @returns Two big-endian bytes.
 */
const word = (n: number) => {
  const b = zero(2);
  b.writeUInt16BE(n);
  return b;
};
/** Encode a snapshot field.
 * @param n - Unsigned 32-bit value.
 * @returns Four big-endian bytes.
 */
const int = (n: number) => {
  const b = zero(4);
  b.writeUInt32BE(n);
  return b;
};
/** Encode an outer container field.
 * @param n - Unsigned 32-bit value.
 * @returns Four little-endian bytes.
 */
const le = (n: number) => {
  const b = zero(4);
  b.writeUInt32LE(n);
  return b;
};
/** Concatenate binary fields without implicit padding.
 * @param parts - Fields in wire order.
 * @returns A new buffer with the combined bytes.
 */
const join = (...parts: Uint8Array[]) => Buffer.concat(parts);
/** Frame a section in the outer file.
 * @param data - Bytes of a single section.
 * @returns A little-endian length and the section itself.
 */
const block = (data: Buffer) => join(le(data.length), data);
/** Write a short reference list with a one-byte count.
 * @param ids - Object identifiers in registry order.
 * @returns The count followed by the references.
 */
const list = (...ids: number[]) => join(byte(ids.length), ...ids.map(int));
/** Encode an ASCII name in the public header.
 * @param name - Fixture name without its terminator.
 * @returns Length, name and a trailing zero.
 */
const text = (name: string) => join(byte(name.length + 1), Buffer.from(name), byte(0));

/** Close a first occurrence of an object.
 * @param id - Object identifier.
 * @param kind - Type tag used at the start.
 * @returns The expected 16-bit check word.
 */
const trailer = (id: number, kind: number) => word(65535 ^ id ^ kind);

/** Serialize the three independent ship queues in the first harbor. The cargo
 * and attacker have implicit types, but a passenger carries its own type tag.
 * @param modern - Whether figures carry an additional armor flag.
 * @returns One ware, one helper and one attacking private bound for port 5.
 */
function harborQueues(modern: boolean) {
  const origin = join(word(2), word(0));
  const target = join(word(4), word(0));
  // Boards awaiting shipment at port 3. Both the location and HQ are references.
  const ware = join(int(11), byte(6), byte(3), int(3), byte(23), int(1), target, trailer(11, 57));

  // Neither figure is moving on a road. The helper has an explicit goal,
  // while a soldier on duty stores its home building in the soldier record.
  const movement = join(byte(9), origin, zero(2 + 4 + 9));
  const route = zero(1 + 4 + (modern ? 5 : 4));
  const passenger = join(
    int(12),
    word(41),
    movement,
    byte(0),
    byte(0),
    route,
    int(1),
    byte(0),
    trailer(12, 41),
  );
  const attacker = join(
    int(13),
    movement,
    byte(3),
    byte(21),
    route,
    byte(0),
    int(1),
    byte(3),
    byte(13),
    int(0),
    target,
    int(0),
    byte(1),
    byte(0),
    int(0),
    word(1),
    origin,
    target,
    int(0),
    trailer(13, 10),
  );
  return join(byte(1), ware, int(1), target, passenger, int(1), target, attacker);
}

/** Three compact rows of independent buildings, with a second owner and two island ports. */
const sites = [
  [1, 2, 0],
  [2, 4, 0],
  [3, 7, 0],
  [4, 4, 0],
  [5, 7, 0],
  [6, 2, 1],
] as const;

/** Kai and Ada own the test sites. A third player can remain in the lobby without any stores. */
type Controller = 'human' | 'computer';
type Lobby =
  | readonly [Controller, Controller, Controller?]
  | readonly [Controller, 'locked' | 'free', Controller];

/** Build a document without relying on the production reader or patch planner.
 * @param options - Snapshot variant, compression and optional malformed data mutations.
 * @returns A stand-alone binary fixture and independently computed locations for assertions.
 */
export function rttrFixture(
  options: {
    version?: 9 | 14 | 15;
    players?: Lobby;
    packed?: boolean;
    wine?: boolean;
    leather?: boolean;
    harborQueues?: boolean;
    /** Replace Kai's second warehouse (object 4) with another headquarters. */
    secondHeadquarters?: boolean;
    empty?: boolean;
    industry?: boolean;
    mutate?: (raw: Buffer, locations: number[], totals: number[]) => void;
  } = {},
) {
  const { version = 15, packed = true, empty = false } = options;
  const modern = version !== 9;
  const { wine = modern, leather = modern } = options;
  const queued = options.harborQueues && !empty;
  const industry = options.industry && modern && !empty;
  const extraObjects = (industry ? 2 : 1) + (queued ? 3 : 0);
  const goods = modern ? 40 : 35;
  const rows = modern ? 78 : 67;
  const [first, second, third = 'locked'] = options.players ?? ['human', 'computer'];
  const codes = { free: 0, human: 1, locked: 2, computer: 3 };
  const states = [codes[first], codes[second], codes[third]];
  const active = states.flatMap((state, index) => (state === 1 || state === 3 ? [index] : []));
  const names = ['Kai', 'Ada', 'Bo'].slice(0, active.length);
  const slots = sites
    .filter(() => !empty)
    .map(
      ([id, kind, owner]) =>
        [id, options.secondHeadquarters && id === 4 ? 2 : kind, active[owner]!] as const,
    );
  const map = [
    Buffer.from('VER\0'),
    int(version),
    int(slots.length + 2 + extraObjects),
    word(8),
    word(8),
    byte(9),
    Buffer.from('greenland'),
    int(queued ? 13 : industry ? 10 : 8),
  ];
  const locations: number[] = [];
  const totals: number[] = [];
  /** Compute the offset before appending the next field.
   * @returns Current snapshot byte length.
   */
  const length = () => map.reduce((sum, b) => sum + b.length, 0);
  /** Write the common building header and road links.
   * @param id - Unique map object identifier.
   * @param kind - Object type tag.
   * @param x - Map column.
   * @param y - Map row.
   * @param owner - Player slot index.
   * @returns Header with six absent links.
   */
  const objectStart = (id: number, kind: number, x: number, y: number, owner: number) =>
    join(int(id), word(kind), byte(kind === 46 ? 2 : 6), word(x), word(y), byte(owner), zero(24));
  for (let tile = 0; tile < 64; tile++) {
    const site = slots[tile];
    map.push(
      byte(tile === 0 ? 1 : 0),
      byte(industry && tile === 10 ? 1 : 0),
      byte(industry && tile === 0 ? 1 : 0),
      zero(2),
      byte(1),
      byte(65),
      byte(1),
      byte(65),
      zero(2),
      byte(1),
      zero(4),
    );
    if (!tile) map.push(byte(1), zero(4), byte(1), zero(10), zero(2));
    else map.push(zero(3));
    if (site) {
      const [id, kind, owner] = site;
      map.push(
        objectStart(id, kind, tile, 0, owner),
        byte(kind === 2 ? 0 : kind === 7 ? 39 : 29),
        zero(10),
      );
      // No leaving soldiers. One production timer references its owning building.
      map.push(zero(modern ? 13 : 17), zero(4));
      if (id === 1) map.push(int(9), int(1), zero(12), word(65535 ^ 9));
      else map.push(int(0));
      map.push(zero(12), zero(modern ? 60 : 40));
      locations[id] = length();
      for (let i = 0; i < rows; i++) {
        const value = i === 23 ? 20 : i === goods + 21 ? 10 : 0;
        map.push(int(value), int(i === 23 ? 18 : value), byte(i === 23 ? 4 : 0));
      }
      if (modern) map.push(int(3), zero(16), int(3), zero(16));
      if (kind === 2) map.push(byte(0));
      if (kind === 7) {
        map.push(int(2), int(3), byte(1), zero(2), int(1), zero(4 + 12));
        map.push(queued && id === 3 ? harborQueues(modern) : zero(1 + 8));
      }
      map.push(trailer(id, kind));
    } else if (industry && (tile === 6 || tile === 7)) {
      // The production register expects the base class even for these subclasses.
      const [id, kind, type, queues] =
        tile === 6 ? ([9, 6, 36, 1] as const) : ([10, 70, 7, 3] as const);
      map.push(
        objectStart(id, kind, tile, 0, 0),
        byte(type),
        zero(10),
        zero(4 + 4 + 8 + 11),
        zero(queues),
        zero(13),
        trailer(id, kind),
      );
    } else if (tile === 10) map.push(objectStart(7, 46, 2, 1, 0), zero(34), trailer(7, 46));
    else map.push(int(0));
    map.push(zero(7));
  }
  // Sea and port graph, a Lua payload and a reference to the already emitted event.
  map.push(
    byte(0),
    int(1),
    int(2),
    int(1),
    zero(16),
    int(1),
    zero(version === 15 ? 12 : 8),
    zero(20),
    byte(0),
  );
  if (industry) map.push(int(0));
  else map.push(int(3), Buffer.from('lua'), int(0xc0deba5e), int(1), byte(13), int(0xc001c0de));
  map.push(empty ? int(0) : join(int(1), int(9)), int(10));
  if (!industry) map.push(int(8), int(100), byte(0), byte(0), trailer(8, 65));
  for (const [owner, state] of states.entries()) {
    map.push(byte(state));
    if (!active.includes(owner)) continue;
    const mine = slots.filter((s) => s[2] === owner);
    map.push(
      byte(0),
      list(...mine.map((s) => s[0])),
      list(...mine.filter((s) => s[1] === 7).map((s) => s[0])),
    );
    map.push(
      industry && !owner ? join(list(9), list(10), zero(30)) : zero(modern ? 32 : 26),
      zero(3),
      industry && !owner ? join(int(1), byte(8), int(9)) : int(0),
      queued && !owner ? join(list(11), zero(7)) : zero(8),
      zero(46 * goods),
      zero(1 + (modern ? 38 : 32) + goods + 32),
    );
    totals[owner] = length();
    map.push(
      ...Array.from({ length: modern ? 83 : 67 }, (_, i) => int(i >= 78 ? 15 : 200)),
      zero(7921),
    );
  }
  const raw = join(...map);
  options.mutate?.(raw, locations, totals);
  /** Construct an occupied lobby slot.
   * @param state - Human or computer state.
   * @param name - ASCII player name.
   * @returns Version-specific lobby record.
   */
  const player = (state: number, name: string) =>
    join(
      byte(state),
      zero(state === 3 ? 2 : 0),
      int(name.length),
      Buffer.from(name),
      zero(modern ? 10 : 6),
    );
  const lobby = join(
    byte(states.length),
    ...states.map((state, owner) =>
      active.includes(owner) ? player(state, names[active.indexOf(owner)]!) : byte(state),
    ),
  );
  const settings = join(
    byte(0),
    byte(industry ? 0 : 3),
    zero(5),
    int(2),
    int(0x1000000),
    int(+wine),
    int(0x1000001),
    int(+leather),
  );
  const prefix = join(
    Buffer.from('RTTRSV'),
    byte(4),
    byte(+modern),
    zero(16),
    text('Island'),
    le(names.length),
    ...names.map(text),
    le(200),
    block(lobby),
    block(settings),
  );
  /** Wrap a snapshot with the selected compression mode.
   * @param payload - Serialized map, events and players.
   * @returns A complete SAV file including its lobby and settings.
   */
  const encode = (payload: Buffer) =>
    join(
      prefix,
      packed
        ? join(le(1), le(payload.length), block(Buffer.from(compress(payload))))
        : block(payload),
    );
  return { bytes: encode(raw), locations, totals, raw, encode, goods };
}
