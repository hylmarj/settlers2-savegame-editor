import { militarySite } from './militaryView';
import type { MilitarySite } from './MilitaryRecord';
import { SaveError } from '../core/SaveError';
import type { World } from '../model/World';
import type { Road } from '../model/Road';
import type { Container } from './Container';
import { Cursor, requireData } from './Cursor';
import { Graph } from './Graph';
import { layout } from './layout';

/** Read fog data without treating buildings seen in the past as editable objects.
 * @param r - Cursor at one player's visibility byte.
 * @returns Nothing. Fog objects are small value records, never graph pointers.
 */
function fog(r: Cursor) {
  const visibility = r.byte();
  requireData(visibility <= 2);
  if (visibility !== 1) return;
  r.skip(4);
  const size = [0, 2, 4, 6, 2, 2][r.byte()];
  requireData(size !== undefined);
  r.skip(size + 8);
}
/** Require the same building to appear at the declared map position exactly once.
 * @param graph - Complete reference context for the current node.
 * @param x - Expected map column.
 * @param y - Expected map row.
 * @returns One for a storage building or military post, zero otherwise.
 */
function tileBuilding(graph: Graph, x: number, y: number) {
  const id = graph.object();
  const point = graph.records.get(id)?.building ?? graph.posts.get(id);
  if (!point) return 0;
  requireData(point.x === x && point.y === y);
  return 1;
}

/** Traverse every tile and bind storage definitions to their actual coordinates.
 * @param graph - Object and event identity tables for this world.
 * @param width - Number of columns.
 * @param height - Number of rows.
 * @param players - Lobby capacity, including unused slots.
 * @returns Road segments in map coordinates.
 */
function grid(graph: Graph, width: number, height: number, players: number) {
  const { r } = graph;
  const roads: Road[] = [];
  let buildings = 0;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const links = r.take(3);
      requireData(links[0]! <= 3 && links[1]! <= 3 && links[2]! <= 3);
      r.skip(2);
      r.skip(r.count());
      r.skip(r.count());
      r.skip(2);
      const owner = r.byte() - 1;
      r.skip(4);
      for (let i = 0; i < players; i++) fog(r);
      buildings += tileBuilding(graph, x, y);
      graph.list();
      r.skip(6);
      for (let i = 0; i < 3; i++) {
        if (!links[i]) continue;
        const endX = x + (i === 0 ? 1 : (y % 2) + 1 - i);
        const endY = y + Number(i > 0);
        if (owner >= 0 && endX >= 0 && endX < width && endY < height) {
          roads.push(
            Object.freeze({
              owner,
              points: Object.freeze([Object.freeze({ x, y }), Object.freeze({ x: endX, y: endY })]),
            }),
          );
        }
      }
    }
  requireData(graph.records.size + graph.posts.size === buildings);
  return Object.freeze(roads);
}
/** Consume geography and script bytes without executing embedded Lua.
 * @param graph - Graph immediately after the last tile.
 * @param version - Neighbor records gained a four-byte sea ID in version 15.
 * @returns Nothing. The event manager follows this section.
 */
function geography(graph: Graph, version: number) {
  const { r } = graph;
  graph.list(58);
  r.skip(r.int() * 4);
  const ports = r.int();
  for (let i = 0; i < ports; i++) {
    r.skip(16);
    for (let side = 0; side < 6; side++) r.skip(r.int() * (version === 15 ? 12 : 8));
  }
  graph.list(8);
  const script = r.int();
  if (script) {
    r.skip(script);
    requireData(r.int() === 0xc0deba5e);
    r.skip(r.int());
    requireData(r.int() === 0xc001c0de);
  }
}
/** Check the independent warehouse and harbor registers, including ownership.
 * @param graph - Complete map object index.
 * @param owner - Player slot being decoded.
 * @param registered - IDs already accounted for by all preceding players.
 * @returns Nothing. Reject any missing, repeated or misclassified pointer.
 */
function register(graph: Graph, owner: number, registered: Set<number>) {
  const ports = new Set<number>();
  for (const id of graph.list()) {
    const entry = graph.records.get(id);
    requireData(entry?.building.owner === owner && !registered.has(id));
    if (entry.building.type === 'harbor') ports.add(id);
    registered.add(id);
  }
  for (const id of graph.list(7)) requireData(ports.delete(id));
  requireData(ports.size === 0);
}
/** Read ordinary buildings and assignments, then skip the production settings.
 * @param graph - Graph at the first production building register.
 * @param owner - Player slot of these military buildings.
 * @param posts - Unique registered posts, collected in player order.
 * @returns Offset of the player's aggregate inventory.
 */
function playerData(graph: Graph, owner: number, posts: Set<number>) {
  const { r, modern } = graph;
  const goods = modern ? 40 : 35;
  for (let i = 0; i < (modern ? 32 : 26); i++) graph.list(5);
  graph.list(8);
  for (const id of graph.list(3)) {
    requireData(graph.posts.get(id)?.owner === owner && !posts.has(id));
    posts.add(id);
  }
  graph.list(56);
  const jobs = r.int();
  for (let i = 0; i < jobs; i++) {
    r.skip(1);
    graph.object();
  }
  graph.list(57);
  graph.list();
  graph.list(61);
  r.skip(r.count() + 4);
  for (let i = 0; i < goods; i++) {
    r.skip(40);
    r.skip(r.count());
    r.skip(r.count() + 4);
  }
  // Build order, transport priorities, military, tool priorities and orders.
  r.skip(1 + (modern ? 38 : 32) + goods + 8 + 12 + 12);
  return r.position;
}
/** Bind every player total to the same slot used by its storage buildings.
 * @param graph - World after the event manager and optional economy handler.
 * @param container - Slot states recorded in the header.
 * @returns Validated military posts and offsets of global goods counters per player.
 */
function players(graph: Graph, container: Container) {
  const { r } = graph;
  const registered = new Set<number>();
  const totals = new Map<number, number>();
  const posts = new Set<number>();
  for (const [owner, slot] of container.slots.entries()) {
    const state = r.byte();
    requireData(state === slot.state);
    if (!slot.controller) continue;
    requireData(r.byte() <= 1);
    register(graph, owner, registered);
    totals.set(owner, playerData(graph, owner, posts));
    r.skip((graph.modern ? 83 : 67) * 4);
    // Four statistical periods, current counters, eight pairs of pacts and emergency flag.
    r.skip(4 * (30 * (9 * 4 + 14 * 2) + 4) + 9 * 4 + 14 * 2 + 8 * 2 * 10);
    requireData(r.byte() <= 1);
  }
  requireData(registered.size === graph.records.size);
  requireData(posts.size === graph.posts.size);
  const military = new Map<number, MilitarySite>();
  for (const id of posts)
    military.set(id, militarySite(graph, graph.posts.get(id)!, container.options.maxRank));
  return { totals, military };
}
/** Index event-manager links independently of their owner fields. An
 * inline definition in the queue is not removable like a four-byte reference.
 * @param graph - Completed map at the event count.
 * @returns Queue bounds, timer identifiers and links safe to remove.
 */
function readTimers(graph: Graph) {
  const { r } = graph;
  const countAt = r.position;
  const count = r.int();
  const links = new Map<number, number>();
  const queued = new Set<number>();
  const words = new DataView(r.bytes.buffer, r.bytes.byteOffset, r.bytes.byteLength);
  for (let i = 0; i < count; i++) {
    const at = r.position;
    graph.event();
    const id = words.getUint32(at);
    requireData(id !== 0 && !queued.has(id));
    queued.add(id);
    if (r.position === at + 4) links.set(id, at);
  }
  const nextAt = r.position;
  const next = r.int();
  requireData(count === 0 || next > graph.highestTimer);
  return {
    countAt,
    count,
    nextAt,
    next,
    links,
    highest: graph.highestTimer,
    references: graph.timerReferences,
  };
}

/** Parse the complete object graph and both ownership registers, with no offset search.
 * @param container - Verified envelope with the uncompressed snapshot.
 * @returns Immutable world plus private addresses used for transactional export.
 * @throws SaveError for unsupported layouts, an inconsistent graph or no verified warehouse.
 */
export function snapshot(container: Container) {
  const r = new Cursor(container.raw);
  const magic = r.int(),
    version = r.int();
  if (magic !== 0x56455200 || ![9, 14, 15].includes(version)) throw new SaveError('format');
  const modern = version >= 14;
  const objects = r.int(),
    width = r.word(),
    height = r.word();
  requireData(width > 0 && height > 0 && width * height <= 1024 * 1024);
  r.skip(r.count());
  const keys = layout(modern, container.options);
  const counter = r.position;
  const graph = new Graph(r, modern, keys, r.int());
  const roads = grid(graph, width, height, container.slots.length);
  geography(graph, version);
  const timers = readTimers(graph);
  if (container.options.economy) graph.object(65);
  const { totals, military } = players(graph, container);
  graph.verify(objects, timers.count);
  const records = graph.records;
  if (!records.size) throw new SaveError('empty');
  const world: World = Object.freeze({
    width,
    height,
    roads,
    flags: Object.freeze(graph.flags),
    skipped: 0,
    military: Object.freeze(Array.from(military.values(), (entry) => entry.building)),
    buildings: Object.freeze(Array.from(records.values(), (entry) => entry.building)),
    names: Object.freeze(container.slots.map((slot) => slot.name)),
    controllers: Object.freeze(container.slots.map((slot) => slot.controller)),
  });
  return { world, records, totals, keys, version, military, timers, counter, objects };
}
