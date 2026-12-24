import type { MilitaryBuilding, PostType } from '../model/MilitaryBuilding';
import type { MilitaryImport } from '../model/MilitaryImport';
import type { Point } from '../model/Point';
import type { BinaryReader } from './BinaryReader';
import type { DosTables } from './DosTables';
import { GoldCoinOrders } from './GoldCoinOrders';
import type { TransportNetwork } from './TransportNetwork';

const FREE = 0xffff;
const unverified: MilitaryImport = Object.freeze({
  military: Object.freeze([]),
  militaryStatus: 'unverified',
});
// Structure type, resident limit and coin slots in the DOS 1.51 building table.
const kinds = new Map<number, readonly [PostType, number, number]>([
  [25, ['barracks', 2, 1]],
  [26, ['guardhouse', 3, 2]],
  [27, ['watchtower', 6, 4]],
  [28, ['fortress', 9, 6]],
]);

/**
 * A completed structure can still be waiting for its first soldier. Do not
 * simulate a territorial occupation or override a transitional military flag.
 * @param phase - Occupation flags from structure byte seven.
 * @param present - Number of residents in the garrison table.
 * @returns Whether this is an established post in a known operating state.
 */
function stationed(phase: number, present: number): boolean {
  return present > 0 && (phase === 0x10 || phase === 0x14);
}

/**
 * Keep pending requests separate from coins already delivered. An
 * inconsistent order or unsupported flag leaves the garrison visible but
 * locks edits because a single coin can initiate changes to several ranks.
 * @param tables - Shared layout copied from the original TRANS.
 * @param orders - All coin requests keyed by entrance.
 * @param slot - Garrison slot linking to the current structure.
 * @param coinCapacity - Number of coin slots in this building type.
 * @returns Coin state and independent permissions for the editing controls.
 */
function capabilities(
  tables: DosTables,
  orders: GoldCoinOrders,
  slot: number,
  coinCapacity: number,
) {
  const { reader, garrisons, structures } = tables;
  const garrison = garrisons.at(slot);
  const structure = structures.at(reader.word(garrison));
  const balance = orders.balance(structure, reader.byte(garrison + 4));
  const state = reader.byte(structure + 8);
  const acceptsCoins = state === 1 || state === 5 ? state === 1 : null;
  const stock = reader.byte(structure + 16) & 15;
  const active =
    stationed(reader.byte(structure + 7), reader.byte(garrison + 6)) &&
    acceptsCoins !== null &&
    balance !== undefined &&
    stock + balance.count <= coinCapacity &&
    (acceptsCoins || balance.waiting === 0);
  const editableDelivery = active && balance.cancel;
  return {
    coinCapacity,
    coins: balance ? stock : null,
    incomingCoins: balance?.count ?? null,
    waitingCoins: editableDelivery ? balance.waiting : 0,
    acceptsCoins,
    editableCoins: active,
    editableRanks: active,
    editableCount: active,
    editableDelivery,
  };
}

/**
 * Resolve a sparse garrison slot. Captured buildings may retain the former
 * owner's byte in the structure. Use the current owner from the garrison
 * and require agreement with the entrance flag.
 * @param id - Structure number from an occupied garrison slot.
 * @param network - Verified entrance flags and wrapping map dimensions.
 * @param tables - Shared DOS record tables.
 * @param orders - Coin requests by player and entrance.
 * @param slot - Index in the garrison table, including unused holes.
 * @returns A frozen post or undefined for an unfinished or inconsistent record.
 */
function readPost(
  id: number,
  network: TransportNetwork,
  tables: DosTables,
  orders: GoldCoinOrders,
  slot: number,
): MilitaryBuilding | undefined {
  if (id >= tables.structures.capacity) return undefined;
  const { reader } = tables;
  const at = tables.garrisons.at(slot);
  const structure = tables.structures.at(id);
  const kind = kinds.get(reader.byte(structure));
  if (!kind || reader.word(structure + 20) !== slot || reader.byte(structure + 5) !== 9)
    return undefined;

  const flag = reader.word(structure + 1);
  const owner = reader.byte(at + 4);
  const position = network.buildingSite(flag, owner);
  if (!position) return undefined;

  const [type, capacity, coinCapacity] = kind;
  const reserved = reader.byte(at + 5);
  const present = reader.byte(at + 6);
  if (reader.byte(at + 12) !== capacity || present + reserved > capacity) return undefined;
  const ranks = Array.from({ length: 5 }, (_, rank) => reader.byte(at + 7 + rank));
  if (ranks.reduce((sum, n) => sum + n, 0) !== present) return undefined;
  return Object.freeze({
    id,
    type,
    ...position,
    capacity,
    present,
    reserved,
    ranks: Object.freeze(ranks),
    ...capabilities(tables, orders, slot, coinCapacity),
  });
}

/**
 * Decode completed DOS military posts. Contradictions in this layer
 * must never remove verified storage or change its write addresses.
 * @param reader - Reader after validation of all table boundaries.
 * @param network - Entrance flags and map dimensions.
 * @param tables - Tables from the same file.
 * @param storage - Already verified storage tiles, unavailable for military use.
 * @returns Verified posts in slot order and a warning if the list is incomplete.
 * A contradictory header invalidates the whole list. A bad individual link
 * leaves unrelated posts available when the allocation count is trustworthy.
 */
export function readGoldMilitary(
  reader: BinaryReader,
  network: TransportNetwork,
  tables: DosTables,
  storage: readonly Point[],
): MilitaryImport {
  const { garrisons, structures, orders } = tables;
  // Respect the original allocation ceilings before allocating auxiliary maps.
  if (
    garrisons.capacity > 4000 ||
    orders.capacity > 15000 ||
    garrisons.used + storage.length > structures.used
  )
    return unverified;
  const requests = new GoldCoinOrders(tables);
  const tiles = new Map<number, MilitaryBuilding | null>();
  for (const point of storage) tiles.set(point.y * network.width + point.x, null);
  let occupied = 0;
  for (let slot = 0; slot < garrisons.capacity; slot++) {
    // Even a declared count of zero must agree with the occupied slots.
    const id = reader.word(garrisons.at(slot));
    if (id === FREE) continue;
    occupied++;
    const post = readPost(id, network, tables, requests, slot);
    if (!post) continue;
    const tile = post.y * network.width + post.x;
    tiles.set(tile, tiles.has(tile) ? null : post);
  }
  if (occupied !== garrisons.used) return unverified;
  const military = Object.freeze([...tiles.values()].filter((post) => post !== null));
  if (military.length === occupied) return { military };
  return military.length ? { military, militaryStatus: 'partial' } : unverified;
}
