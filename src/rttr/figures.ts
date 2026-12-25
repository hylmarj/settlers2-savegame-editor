import type { GraphPort } from './GraphPort';
import { requireData } from './Cursor';

/** Advance past a mobile object's position, current move and pause state.
 * @param g - Graph being read, positioned at the base node.
 * @returns Node type and coordinates read before any nested timer definition.
 */
export function movement(g: GraphPort) {
  const node = g.r.byte();
  const x = g.r.word(),
    y = g.r.word();
  g.r.skip(2);
  g.event();
  g.r.skip(9);
  return { node, x, y };
}

/** Consume route state shared by soldiers, workers and carriers.
 * @param g - Current figure at its node header.
 * @returns Position, state, job and actual player recorded by this figure.
 */
function figureBase(g: GraphPort) {
  const position = movement(g);
  const { r } = g;
  const state = r.byte();
  // Traveling, returning, wandering and working select distinct pointer layouts.
  requireData(state <= 3);
  const job = r.byte();
  const owner = r.byte();
  g.object(56);
  // Route position, direction and ship flag precede the optional armor flag.
  r.skip(4);
  const armorFlag = g.modern ? r.byte() : 0;
  if (state < 2) g.object();
  r.skip(1);
  if (state === 2) r.skip(16);
  return { ...position, state, job, owner, armorFlag };
}

/** Follow a deployed soldier's references, leaving the garrison unchanged.
 * @param g - Current graph and cursor.
 * @param kind - Concrete soldier wire type.
 * @param state - Common movement state.
 * @returns The home object ID if present and the current duty of a defender.
 */
function soldier(g: GraphPort, kind: number, state: number) {
  const home = state === 1 || state === 2 ? 0 : g.object();
  g.r.skip(1);
  // Passive troops store only a healing timer after their hit points.
  if (kind === 12) {
    g.event();
    return { home, task: 0 };
  }
  const task = g.r.byte();
  g.object();
  g.r.skip(4);
  if (kind === 11) {
    if (task !== 0) g.object(10);
    return { home, task };
  }
  // Neither an idle soldier nor one returning home keeps a target.
  if (task < 2) return { home, task: 0 };
  if (kind === 9) {
    g.object(10);
    g.object();
    return { home, task: 0 };
  }
  g.object();
  g.r.skip(1);
  g.r.skip(g.r.count());
  g.object(9);
  g.r.skip(2);
  // The blocking timer exists only while an attacker waits at the enemy flag.
  if (task === 7) g.event();
  g.r.skip(12);
  return { home, task: 0 };
}

/** Read the workplace reference and role-specific continuation.
 * @param g - Current graph and cursor.
 * @param kind - Worker type, including the optional production chains.
 * @param state - Movement state of this worker.
 * @returns Nothing. The caller verifies the object's safety word.
 */
function worker(g: GraphPort, kind: number, state: number) {
  const task = g.r.byte();
  if (state !== 1 && state !== 2) {
    g.object();
    g.r.skip(2);
  }
  // Hunters and skinners share an animal reference. Only hunters store an aim point.
  if ([20, 71].includes(kind) && task !== 0 && task !== 2) {
    g.object(54);
    if (kind === 20) g.r.skip(5);
  }
  g.r.skip(workerBytes[kind] ?? 0);
}

// Fixed tails after the common worker fields. Farmhands include a destination.
const workerBytes: Readonly<Record<number, number>> = {
  15: 4, // Woodcutter destination.
  16: 6, // Fisher destination, direction and result.
  17: 4, // Forester destination.
  19: 4, // Stonemason destination.
  21: 5, // Farmer destination and harvest flag.
  31: 1, // Next metalworking tool.
  32: 1, // Sword or shield selection.
  36: 4, // Ship construction point.
  40: 12, // Catapult wheel position, target and distance.
  42: 6, // Charcoal pile position, phase and material.
  66: 5, // Winegrower destination and harvest flag.
  68: 1, // Temple production mode.
};

/** Follow references specific to carriers, builders, explorers and traders. */
const specialists: Readonly<Record<number, (g: GraphPort) => void>> = {
  // Carrier. Only a stranded boat carrier stores a path to shore.
  14: (g) => {
    const { r } = g;
    r.skip(1);
    const state = r.byte();
    r.skip(1);
    g.object(56);
    g.object(57);
    g.event();
    r.skip(12);
    if (state === 9) r.skip(r.count());
  },
  // Builder and both offsets relative to the construction site.
  33: (g) => {
    g.r.skip(1);
    g.object(8);
    g.r.skip(9);
  },
  // Ground leveler and its next direction.
  34: (g) => {
    g.r.skip(1);
    g.object(8);
    g.r.skip(1);
  },
  // Geologist. Candidate nodes use a fixed-width count followed by map coordinates.
  35: (g) => {
    g.object(46);
    g.r.skip(3);
    g.r.skip(g.r.int() * 4 + 11);
  },
  // Scout traveling from a flag.
  37: (g) => {
    g.object(46);
    g.r.skip(9);
  },
  // Warehouse worker carrying a ware.
  39: (g) => {
    g.object(57);
    g.r.skip(2);
  },
  41: () => {}, // Passive workers have no fields after the common figure record.
  // Trade leader. The route length is stored as a four-byte integer.
  63: (g) => {
    g.r.skip(8);
    g.r.skip(g.r.int() + 8);
    g.object(64);
    g.r.skip(8);
  },
  // Trade donkey. The route length uses variable-length encoding.
  64: (g) => {
    g.object(64);
    g.r.skip(1);
    g.r.skip(g.r.count());
  },
};

/** Consume a complete figure definition, following nested references in wire order.
 * @param g - Current graph and cursor.
 * @param kind - Type read from the reference or supplied by the owning object.
 * @returns Actual identity, position and assignment for soldiers, nothing for civilians.
 */
export function readFigure(g: GraphPort, kind: number) {
  requireData(kind >= 9 && kind <= 73);
  const figure = figureBase(g);
  if (kind <= 12) return { ...figure, ...soldier(g, kind, figure.state) };
  const special = specialists[kind];
  if (special) return special(g);
  worker(g, kind, figure.state);
}
