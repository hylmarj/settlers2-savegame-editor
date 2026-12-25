import type { Flag } from '../model/Flag';
import type { Inventory } from '../model/Inventory';
import { goldStockKeys } from '../core/stockOffsets';
import type { Road } from '../model/Road';
import type { World } from '../model/World';

// Hand-drawn roads in staggered grid coordinates. Each line describes one
// continuous route. Repeated coordinates join neighboring branches.
// prettier-ignore
const west = [
  [[3,28], [7,28], [10,31], [14,31], [18,30], [21,26], [26,26], [29,24], [32,26], [36,25], [40,28], [44,28]],
  [[10,31], [9,27], [11,22], [16,21], [18,17], [23,16], [26,12], [30,12], [32,9], [37,9]],
  [[18,30], [16,26], [16,21], [21,23], [21,26]],
  [[23,16], [25,19], [29,20], [29,24]],
  [[30,12], [33,16], [38,16], [41,19], [40,24], [36,25]],
  [[33,16], [32,20], [32,26]],
  [[7,28], [5,22], [8,19], [11,22]],
  [[14,31], [16,36], [14,40], [16,44], [14,49], [11,53], [8,54], [7,58], [11,61], [16,60], [18,56], [17,52], [14,49]],
  [[10,31], [7,35], [8,39], [14,40], [11,44], [8,44], [5,47], [6,51], [11,53]],
  [[16,36], [20,35], [24,32], [29,32], [32,26]],
  [[20,35], [21,40], [24,43], [23,47], [19,47], [16,44]],
  [[24,43], [28,42], [31,38], [34,38], [37,34], [36,30], [40,28]],
  [[29,32], [31,38], [27,38], [24,35], [24,32]],
  [[17,52], [20,51], [23,47], [27,48], [30,52], [34,51], [36,46], [41,44]],
  [[28,42], [27,48]],
  [[18,56], [24,56], [27,60], [30,59], [30,52]],
  [[16,60], [19,64], [24,64], [27,60]],
  [[34,38], [38,40], [41,44], [45,42], [46,38]],
] as const;

// prettier-ignore
const east = [
  [[53,18], [57,17], [61,12], [67,13], [71,10], [75,12], [75,17], [72,21], [72,26]],
  [[57,17], [60,21], [64,21], [67,25], [72,26], [76,29], [81,27], [83,22], [87,22], [90,26]],
  [[67,13], [66,18], [64,21], [69,19], [72,21]],
  [[75,17], [79,18], [83,15], [87,17], [87,22]],
  [[79,18], [78,23], [81,27]],
  [[60,21], [57,25], [52,26], [50,31], [54,35], [59,34], [62,29], [67,25]],
  [[72,26], [69,31], [65,33], [62,29]],
  [[76,29], [76,34], [72,37], [69,31]],
  [[81,27], [84,31], [83,36], [79,38], [76,34]],
  [[59,34], [58,39], [62,43], [66,44], [69,40], [72,37], [75,42], [79,43], [79,38]],
  [[54,35], [52,40], [55,44], [53,48], [57,52], [62,50], [62,43]],
  [[58,39], [55,44]],
  [[65,33], [64,37], [69,40]],
  [[66,44], [68,49], [66,54], [62,50]],
  [[68,49], [73,48], [75,42], [79,43], [82,47], [86,47]],
  [[66,54], [70,57], [74,55], [73,48]],
  [[57,52], [56,56], [60,59], [63,59], [66,54]],
] as const;

/**
 * Build a full inventory from the five fields needed to compare buildings.
 * All other quantities start at zero, including tools and intermediate ranks.
 * @param logs - Logs available for construction.
 * @param boards - Boards in storage.
 * @param stones - Stones in storage.
 * @param privates - Available soldiers at the lowest rank.
 * @param generals - Available soldiers at the highest rank.
 * @returns A new inventory with every catalog item present.
 */
function stock(
  logs: number,
  boards: number,
  stones: number,
  privates: number,
  generals: number,
): Inventory {
  const empty = Object.fromEntries(goldStockKeys.map((item) => [item, 0])) as Inventory;
  return { ...empty, logs, boards, stones, privates, generals };
}

/**
 * Create a small, wholly synthetic example of two settlements. The example
 * contains a gap in its storage ids and a valid empty warehouse. No personal
 * files are embedded, and there is no underlying binary file to download.
 *
 * @returns A fresh world containing five buildings, roads and junction flags.
 * @example const world = demoWorld();
 */
export function demoWorld(): World {
  const junctions = new Map<string, Flag>();
  const roads: Road[] = [];
  for (const [owner, routes] of [west, east].entries()) {
    for (const route of routes) {
      const points = route.map(([x, y]) => ({ x, y }));
      for (const point of points) {
        junctions.set([owner, point.x, point.y].join('/'), { ...point, owner });
      }
      roads.push({ owner, points });
    }
  }

  // Mirror the DOS controls without constructing an exportable byte stream.
  const permissions = {
    editableCoins: true,
    editableDelivery: true,
    editableRanks: true,
    editableCount: true,
  };
  return {
    width: 96,
    height: 80,
    skipped: 0,
    roads,
    flags: [...junctions.values()],
    military: [
      {
        id: 11,
        type: 'barracks',
        owner: 0,
        x: 19,
        y: 16,
        capacity: 2,
        ...permissions,
        coinCapacity: 1,
        coins: 0,
        incomingCoins: 1,
        waitingCoins: 1,
        acceptsCoins: true,
        present: 1,
        reserved: 1,
        ranks: [1, 0, 0, 0, 0],
      },
      {
        id: 12,
        type: 'guardhouse',
        owner: 0,
        x: 29,
        y: 51,
        capacity: 3,
        ...permissions,
        coinCapacity: 2,
        coins: 1,
        incomingCoins: 0,
        acceptsCoins: false,
        present: 2,
        reserved: 0,
        ranks: [1, 1, 0, 0, 0],
      },
      {
        id: 13,
        type: 'watchtower',
        owner: 1,
        x: 58,
        y: 12,
        capacity: 6,
        ...permissions,
        coinCapacity: 4,
        coins: 2,
        incomingCoins: 0,
        acceptsCoins: true,
        present: 4,
        reserved: 0,
        ranks: [1, 1, 2, 0, 0],
      },
      {
        id: 14,
        type: 'fortress',
        owner: 1,
        x: 75,
        y: 41,
        capacity: 9,
        ...permissions,
        coinCapacity: 6,
        coins: 3,
        incomingCoins: 0,
        acceptsCoins: false,
        present: 7,
        reserved: 1,
        ranks: [2, 2, 0, 1, 2],
      },
    ],
    buildings: [
      {
        id: 0,
        buildingId: 2,
        owner: 0,
        type: 'hq',
        x: 14,
        y: 30,
        stock: { ...stock(12, 22, 34, 22, 0), helpers: 31, builders: 4, scouts: 2, packDonkeys: 8 },
      },
      { id: 1, buildingId: 1, owner: 1, type: 'hq', x: 71, y: 25, stock: stock(36, 48, 18, 12, 2) },
      {
        id: 3,
        buildingId: 5,
        owner: 0,
        type: 'warehouse',
        x: 31,
        y: 25,
        stock: stock(4, 17, 11, 3, 1),
      },
      {
        id: 4,
        buildingId: 0,
        owner: 0,
        type: 'warehouse',
        x: 11,
        y: 52,
        stock: stock(0, 0, 0, 0, 0),
      },
      { id: 5, buildingId: 3, owner: 1, type: 'harbor', x: 62, y: 42, stock: stock(2, 8, 1, 6, 4) },
    ],
  };
}
