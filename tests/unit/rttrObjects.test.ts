import { describe, expect, it } from '@jest/globals';
import { SaveError } from '../../src/core/SaveError';
import { probe, record, verifyRecord, type Layout, type Link } from '../fixtures/rttrRecord';
import { readNode } from '../../src/rttr/nodes';

type RecordCase = readonly [kind: number, name: string, fields: Layout];

const movement = [7, 'event', 9] as const;
const workplace = ['object', 2] as const;
const activeSoldier = ['object', 4] as const;
const attack = ['object', 1, [3], 3, 'object:9', 2] as const;
const carrier = [1, 'object:56', 'object:57', 'event', 12] as const;
const directionCount = [0, 0, 0, 3] as const;

/**
 * Exercise the generic node dispatch even when the record belongs to a figure.
 * @param modern - Selects either the v9 or v15 layout.
 * @param kind - Concrete game object type.
 * @param fields - Object fields in wire order.
 * @returns Nothing. Fails if the parser misreads a reference or a byte boundary.
 */
function checkRecord(modern: boolean, kind: number, fields: Layout): void {
  verifyRecord(modern, fields, (graph) => readNode(graph, kind));
}

// Wire types follow GO_Type. A variable vector count has one or more base-128
// bytes. Geologist and trade path counts are instead fixed-width unsigned ints.
const nodes: readonly RecordCase[] = [
  [43, 'extension', [1, 'object']],
  [44, 'environment object', [10]],
  [45, 'fire', [6, 'event']],
  [47, 'grain field', [8, 'event']],
  [48, 'granite', [3]],
  [49, 'sign', [6, 'event', 1]],
  [50, 'skeleton', [6, 'event']],
  [51, 'static object', [10]],
  [52, 'disappearing scenery', [6, 'event', 2]],
  [53, 'tree', [8, 'event', 'event', 1]],
  [55, 'fight', [3, 'event', 1, 'object', 'object']],
  [56, 'long road', [1, 'object', 'object', [0x81, 1], 129, 'object:14', 'object:14']],
  [57, 'ware', [2, 'object', 1, 'object', 4]],
  [58, 'catapult stone', [25, 'event']],
  [60, 'ship construction site', [7]],
  [61, 'ship with a name and a route', [...movement, 9, [6], 6, 17, [2], 2, 'list', 'list:57']],
  [62, 'charcoal pile', [10, 'event']],
  [65, 'economy rules and team bit masks', [4, [3], 3, [2], 8]],
];

const specialists: readonly RecordCase[] = [
  [14, 'road carrier', [1, [4], ...carrier]],
  [14, 'boat carrier with a shore path', [1, [9], ...carrier, [3], 3]],
  [33, 'builder', [1, 'object:8', 9]],
  [34, 'ground leveler', [1, 'object:8', 1]],
  [35, 'geologist with candidate nodes', ['object:46', 3, directionCount, 12, 4, 7]],
  [37, 'scout at a flag', ['object:46', 9]],
  [39, 'warehouse worker', ['object:57', 2]],
  [41, 'passive worker', []],
  [63, 'trade leader', [8, directionCount, 3, 8, 'object:64', 8]],
  [64, 'trade donkey', ['object:64', 1, [3], 3]],
];

const soldiers: readonly RecordCase[] = [
  [9, 'returning aggressive defender', [[1], ...activeSoldier]],
  [
    9,
    'aggressive defender with an attacker and a target',
    [[5], ...activeSoldier, 'object:10', 'object'],
  ],
  [10, 'attacker marching home', [[1], ...activeSoldier]],
  [10, 'attacker walking to a target', [[5], ...activeSoldier, ...attack, 12]],
  [10, 'attacker blocked at the flag', [[7], ...activeSoldier, ...attack, 'event', 12]],
  [11, 'idle defender', [[0], ...activeSoldier]],
  [11, 'defender tracking an attacker', [[3], ...activeSoldier, 'object:10']],
  [12, 'passive soldier with a healing timer', ['event']],
];

const workers = [
  [13, 'well worker', 0],
  [15, 'woodcutter', 4],
  [16, 'fisher', 6],
  [17, 'forester', 4],
  [18, 'carpenter', 0],
  [19, 'stonemason', 4],
  [21, 'farmer', 5],
  [22, 'miller', 0],
  [23, 'baker', 0],
  [24, 'butcher', 0],
  [25, 'miner', 0],
  [26, 'brewer', 0],
  [27, 'pig breeder', 0],
  [28, 'donkey breeder', 0],
  [29, 'iron smelter', 0],
  [30, 'minter', 0],
  [31, 'metalworker', 1],
  [32, 'armorer', 1],
  [36, 'shipwright', 4],
  [38, 'lookout', 0],
  [40, 'catapult operator', 12],
  [42, 'charcoal burner', 6],
] as const;

describe.each([
  { version: 9, modern: false, routeBytes: 4, burnedStock: 128 },
  { version: 15, modern: true, routeBytes: 5, burnedStock: 172 },
])('RttR v$version object records', ({ modern, routeBytes, burnedStock }) => {
  const traveling = [...movement, [0], 2, 'object:56', routeBytes, 'object', 1] as const;
  const goingHome = [...movement, [1], 2, 'object:56', routeBytes, 'object', 1] as const;
  const wandering = [...movement, [2], 2, 'object:56', routeBytes, 1, 16] as const;
  const working = [...movement, [3], 2, 'object:56', routeBytes, 1] as const;

  it('rejects an unknown figure state before reading a road pointer', () => {
    const { bytes } = record([...movement, [4], 2, 'object:56', routeBytes, 1]);
    const { graph, links } = probe(modern, bytes);
    expect(() => readNode(graph, 41)).toThrow(new SaveError('inconsistent'));
    expect(links).toEqual([[7, 'event']]);
  });

  it.each(nodes)('consumes type %i, %s', (kind, _name, fields) => {
    checkRecord(modern, kind, fields);
  });

  it('follows animal references for the supported professions', () => {
    const links: Link[] = modern ? ['object:20', 'object:71'] : ['object:20'];
    checkRecord(modern, 54, [...movement, 4, ...links]);
  });

  it('consumes all personnel counters in a burned warehouse', () => {
    checkRecord(modern, 59, [10, burnedStock]);
  });

  it.each(specialists)('tracks the movement of type %i, %s', (kind, _name, tail) => {
    checkRecord(modern, kind, [...traveling, ...tail]);
  });

  it.each(soldiers)('follows assignments of type %i, %s', (kind, _name, tail) => {
    checkRecord(modern, kind, [...working, 'object', 1, ...tail]);
  });

  it.each(workers)('reads the workplace of type %i, %s', (kind, _name, length) => {
    checkRecord(modern, kind, [...working, [5], ...workplace, length]);
  });

  it.each([
    [0, []],
    [2, []],
    [10, ['object:54', 5]],
  ] as const)('reads only the hunting fields present in task %i', (task, extra) => {
    checkRecord(modern, 20, [...working, [task], ...workplace, ...extra]);
  });

  it.each([
    ['going home', goingHome],
    ['wandering', wandering],
  ] as const)('omits home and workplace references while %s', (_name, base) => {
    checkRecord(modern, 12, [...base, 1, 'event']);
    checkRecord(modern, 13, [...base, [0]]);
  });
});

describe('RttR v15 add-on objects', () => {
  const working = [...movement, [3], 2, 'object:56', 5, 1] as const;

  it.each([
    [66, 'grape grower', 5],
    [67, 'winemaker', 0],
    [68, 'temple servant', 1],
    [72, 'tanner', 0],
    [73, 'leatherworker', 0],
  ] as const)('reads type %i, %s', (kind, _name, length) => {
    checkRecord(true, kind, [...working, [5], ...workplace, length]);
  });

  it('resolves the animal of a working skinner without hunter coordinates', () => {
    checkRecord(true, 71, [...working, [5], ...workplace, 'object:54']);
  });

  it('reads the growth timer of a vineyard', () => {
    checkRecord(true, 69, [8, 'event']);
  });

  it.each([8, 74])('rejects invalid figure type %i before consuming movement data', (kind) => {
    const { graph } = probe(true, new Uint8Array(0));
    expect(() => readNode(graph, kind)).toThrow(SaveError);
    expect(graph.r.position).toBe(0);
  });
});
