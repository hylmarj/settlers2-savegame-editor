import type { MilitaryRecord } from './MilitaryRecord';
import type { GraphPort } from './GraphPort';
import { requireData } from './Cursor';
import type { StorageRecord } from './StorageRecord';
import type { OwnedPoint } from '../model/OwnedPoint';
import type { Inventory } from '../model/Inventory';
import type { StockKey } from '../model/StockKey';
import { postTypes, soldierRanks } from './layout';

// Building type and serialized class are independent fields. An unfinished
// site always uses class 8, even when its finished form would house troops.
const specializedKinds: Readonly<Partial<Record<number, number>>> = {
  0: 2, // Headquarters.
  7: 70, // Temple.
  29: 4, // Storehouse.
  36: 6, // Shipyard.
  39: 7, // Harbor.
};
const expansionTypes = [3, 5, 6, 7, 8, 15];

/**
 * Check the building type before its class-dependent fields can move the cursor.
 * Type 30 is unassigned. Version 9 also leaves the wine and leather slots unused.
 * @param g - Graph at the building type byte, after the road node.
 * @param kind - Concrete class of the record, including sites under construction.
 * @returns A building type compatible with the serialized class and save version.
 */
function buildingType(g: GraphPort, kind: number): number {
  const type = g.r.byte();
  requireData(type < 40 && type !== 30);
  requireData(g.modern || !expansionTypes.includes(type));
  const expected = postTypes.has(type) ? 3 : (specializedKinds[type] ?? 5);
  requireData(kind === 8 || kind === expected);
  return type;
}

// The index is the building type byte. Each entry counts ordered ware queues.
// Only production buildings use this table. Garrison orders have a separate layout.
const inputQueues = [
  [0, 0, 0, 1, 0, 2, 1, 3, 2, 0], // 0-9
  [3, 3, 3, 3, 0, 1, 1, 0, 0, 0], // 10-19
  [0, 1, 0, 2, 2, 2, 2, 2, 2, 0], // 20-29
  [0, 1, 2, 1, 2, 0, 1, 0, 2, 0], // 30-39
].flat();

/** Advance past a production building's inputs and productivity history.
 * @param g - Graph positioned after the common building data.
 * @param type - Building type for the number of input queues.
 * @param kind - Shipyards and temples append their operating mode.
 * @returns Nothing. References to arriving wares are resolved in place.
 */
function production(g: GraphPort, kind: number, type: number) {
  g.object();
  g.r.skip(4);
  g.event();
  g.event();
  g.r.skip(11);
  const slots = inputQueues[type]!;
  for (let i = 0; i < slots; i++) g.list(57);
  g.r.skip(kind === 5 ? 12 : 13);
}

/** Follow references shared by warehouses and military posts.
 * Aggressors target the post but do not occupy a place in it.
 * @param g - Current graph and snapshot version.
 * @returns The external assignments needed for the occupancy calculation.
 */
function assignments(g: GraphPort) {
  const leaving = g.list().length;
  g.event();
  // Version 9 writes the obsolete four-byte age immediately after the leaving flag.
  g.r.skip(g.modern ? 1 : 5);
  const deployed = g.list().length;
  const attackers = g.list(10).length;
  const interceptors = g.list(9).length;
  const defender = g.object(11);
  return { deployed, defender, busy: leaving + attackers + interceptors > 0 };
}

/** Record the exact limits of each variable-length collection. An order can
 * introduce its own object, and therefore cannot be skipped by multiplying its count.
 * @param g - Graph at the fields particular to a military building.
 * @returns Locations of coin and armor fields, passive soldiers and their assignments.
 */
function garrison(g: GraphPort) {
  const { r } = g;
  const header = r.skip(10);
  g.event();
  const promotion = r.position;
  g.event();
  const promotionBytes = r.position - promotion;
  const incoming = g.list(12).length;
  const incomingCoins = g.list(57).length;
  const start = r.position;
  const residents = g.list(12);
  const end = r.position;
  const distant = g.list(10).length;
  const equipment = r.take(g.modern ? 7 : 0);
  // An event pointer can own its definition. Record each boundary separately.
  const armorOrder = r.position;
  if (g.modern) g.event();
  const armorUpgrade = r.position;
  if (g.modern) g.event();
  const armorUpgradeBytes = r.position - armorUpgrade;
  const incomingArmor = g.modern ? g.list(57).length : 0;
  return {
    header,
    promotion,
    promotionBytes,
    incoming,
    incomingCoins,
    start,
    residents,
    end,
    distant,
    equipment,
    armorOrder,
    armorUpgrade,
    armorUpgradeBytes,
    incomingArmor,
  };
}

/** Skip expeditions, sea connections and passengers without including them in stock.
 * @param g - Harbor immediately after its inventory.
 * @returns Nothing. Nested ship cargo and attackers are resolved first.
 */
function harbor(g: GraphPort) {
  const { r } = g;
  // Boards, stones, a builder and scouts have already been assigned to expeditions.
  r.skip(15);
  g.event();
  r.skip(12);
  g.list(57);
  // The passenger queue is polymorphic. The attack queue contains only attackers.
  for (const type of [undefined, 10]) {
    const size = r.int();
    for (let i = 0; i < size; i++) {
      r.skip(4);
      g.object(type);
    }
  }
}

/** Locate the first visual counter after the queues, timers and five reserve records.
 * @param g - Warehouse positioned after military assignments.
 * @returns Byte offset of the goods array.
 */
function stockStart(g: GraphPort) {
  g.list(57);
  g.r.skip(1);
  g.list();
  g.list(57);
  for (let i = 0; i < 4; i++) g.event();
  // Each rank stores its available reserve and demand. Versions 14 and 15 include armored reserves.
  g.r.skip(g.modern ? 60 : 40);
  return g.r.position;
}

/** Collect protected counts and the displayed amounts. The real balance can differ
 * while workers or wares are in transit. Armored soldiers are a subset of a rank.
 * @param g - Graph positioned at the first goods row.
 * @param keys - Stable keys at their exact wire indices.
 * @returns Immutable inventory and minimum permissible display values.
 */
function stockData(g: GraphPort, keys: readonly (StockKey | null)[]) {
  const { r } = g;
  const stock: Partial<Record<StockKey, number>> = {};
  const minimum: Partial<Record<StockKey, number>> = {};
  const available: Partial<Record<StockKey, number>> = {};
  for (const key of keys) {
    const visual = r.int(),
      real = r.int();
    requireData(r.byte() <= 4);
    if (key) {
      stock[key] = visual;
      available[key] = real;
      minimum[key] = Math.max(0, visual - real);
    }
  }
  if (g.modern) {
    const armor = soldierRanks.map(() => r.int());
    soldierRanks.forEach((key, i) => {
      const visible = armor[i]!;
      const real = r.int();
      requireData(visible <= stock[key]! && real <= available[key]!);
      // A decrease applies to both counters. Neither may drop below its own armored subset.
      minimum[key] = Math.max(visible, stock[key]! - available[key]! + real);
    });
  }
  return {
    stock: Object.freeze(stock) as Inventory,
    minimum: Object.freeze(minimum),
    available: Object.freeze(available),
  };
}

/** Follow a building from its six road links to its exact derived-class tail.
 * @param g - Shared graph reader.
 * @param kind - Serialized object type.
 * @param id - Stable game object ID.
 * @param point - Position and owner decoded from the road node.
 * @param keys - Serialized goods and job table.
 * @param military - Separate destination for military posts when building a full graph.
 * @returns A storage record only for completed headquarters, storehouses and harbors.
 */
export function readBuilding(
  g: GraphPort,
  kind: number,
  id: number,
  point: OwnedPoint,
  keys: readonly (StockKey | null)[],
  military?: Map<number, MilitaryRecord>,
): StorageRecord | undefined {
  const type = buildingType(g, kind);
  g.r.skip(10);
  if (kind === 8) {
    g.object(34);
    g.object(33);
    g.r.skip(5);
    g.list(57);
    g.list(57);
    return;
  }
  if ([5, 6, 70].includes(kind)) {
    production(g, kind, type);
    return;
  }
  const orders = assignments(g);
  if (kind === 3) {
    const post = garrison(g);
    military?.set(id, { ...point, ...orders, ...post, id, kind: type });
    return;
  }
  const start = stockStart(g);
  const stock = stockData(g, keys);
  if (kind === 2) requireData(g.r.byte() < 2);
  if (kind === 7) harbor(g);
  return {
    start,
    building: Object.freeze({
      ...point,
      ...stock,
      id,
      buildingId: id,
      type: kind === 2 ? 'hq' : kind === 4 ? 'warehouse' : 'harbor',
    }),
  };
}
