import type { GraphPort } from './GraphPort';
import { movement, readFigure } from './figures';

/** Readers for node and auxiliary records keyed by the stable GO_Type on disk. */
const nodes: Readonly<Record<number, (g: GraphPort) => void>> = {
  43: (g) => {
    g.r.skip(1);
    g.object();
  },
  44: (g) => g.r.skip(10),
  45: (g) => {
    g.r.skip(6);
    g.event();
  },
  47: (g) => {
    g.r.skip(8);
    g.event();
  },
  48: (g) => g.r.skip(3),
  49: (g) => {
    g.r.skip(6);
    g.event();
    g.r.skip(1);
  },
  50: (g) => {
    g.r.skip(6);
    g.event();
  },
  51: (g) => g.r.skip(10),
  52: (g) => {
    g.r.skip(6);
    g.event();
    g.r.skip(2);
  },
  53: (g) => {
    g.r.skip(8);
    g.event();
    g.event();
    g.r.skip(1);
  },
  54: (g) => {
    movement(g);
    g.r.skip(4);
    g.object(20);
    if (g.modern) g.object(71);
  },
  55: (g) => {
    g.r.skip(3);
    g.event();
    g.r.skip(1);
    g.object();
    g.object();
  },
  56: (g) => {
    g.r.skip(1);
    g.object();
    g.object();
    g.r.skip(g.r.count());
    g.object(14);
    g.object(14);
  },
  57: (g) => {
    g.r.skip(2);
    g.object();
    g.r.skip(1);
    g.object();
    g.r.skip(4);
  },
  58: (g) => {
    g.r.skip(25);
    g.event();
  },
  59: (g) => g.r.skip(10 + (g.modern ? 43 : 32) * 4),
  60: (g) => g.r.skip(7),
  61: (g) => {
    movement(g);
    g.r.skip(9);
    g.r.skip(g.r.count() + 17);
    g.r.skip(g.r.count());
    g.list();
    g.list(57);
  },
  62: (g) => {
    g.r.skip(10);
    g.event();
  },
  65: (g) => {
    g.r.skip(4);
    g.r.skip(g.r.count());
    g.r.skip(g.r.count() * 4);
  },
  69: (g) => {
    g.r.skip(8);
    g.event();
  },
};
/** Read a non-building object, including embedded object and event definitions.
 * @param g - Shared graph reader at the start of the object.
 * @param kind - Serialized object type.
 * @returns Identity, position and assignment for a soldier, nothing for other nodes.
 */
export function readNode(g: GraphPort, kind: number) {
  const node = nodes[kind];
  if (node) return node(g);
  return readFigure(g, kind);
}
