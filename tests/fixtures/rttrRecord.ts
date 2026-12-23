import { expect } from '@jest/globals';
import { SaveError } from '../../src/core/SaveError';
import { Cursor } from '../../src/rttr/Cursor';
import type { GraphPort } from '../../src/rttr/GraphPort';

// Reference descriptors specify both the operation and its implicit wire type.
// Numbers are opaque bytes, arrays specify the actual bytes that select a branch.
export type Link = 'event' | 'object' | 'list' | `object:${number}` | `list:${number}`;
type Field = number | readonly number[] | Link;
export type Layout = readonly Field[];

/**
 * Build a record independently of the parser and log the location of every
 * pointer. Empty lists occupy one byte and null object or timer IDs occupy four.
 * A correct total size alone would miss two swapped references of equal width.
 * @param fields - Expected wire fields in the order written by the game.
 * @returns Encoded record and the required sequence of graph operations.
 */
export function record(fields: Layout) {
  const links: [number, Link][] = [];
  const bytes: number[] = [];
  for (const field of fields) {
    if (typeof field === 'number') bytes.push(...Array(field).fill(0xa6));
    else if (typeof field === 'string') {
      links.push([bytes.length, field]);
      bytes.push(...Array(field.startsWith('list') ? 1 : 4).fill(0));
    } else bytes.push(...field);
  }
  return { bytes: Uint8Array.from(bytes), links };
}

/**
 * Stub only the graph edges. The real bounded cursor must consume each scalar
 * and count, and the parser must request the expected target at each edge.
 * @param modern - Whether the record uses the v15 armor fields.
 * @param bytes - One object body without its ID, type or safety word.
 * @returns A graph adapter with the operations observed in the record.
 */
export function probe(modern: boolean, bytes: Uint8Array) {
  const r = new Cursor(bytes);
  const links: [number, Link][] = [];
  const graph: GraphPort = {
    modern,
    r,
    object: (kind) => {
      links.push([r.position, kind === undefined ? 'object' : `object:${kind}`]);
      return r.int();
    },
    event: () => {
      links.push([r.position, 'event']);
      r.int();
    },
    list: (kind) => {
      links.push([r.position, kind === undefined ? 'list' : `list:${kind}`]);
      r.count();
      return [];
    },
  };
  return { graph, links };
}

/**
 * Validate exact consumption for a complete record and reject its truncated twin.
 * @param modern - Selects either the v9 or the shared v14/v15 layout.
 * @param fields - Full object body, including inherited fields.
 * @param read - Parser under test, called for the complete and truncated records.
 * @returns The result of parsing the complete record.
 */
export function verifyRecord<T>(modern: boolean, fields: Layout, read: (graph: GraphPort) => T): T {
  const wire = record(fields);
  const { graph, links } = probe(modern, wire.bytes);
  const result = read(graph);
  expect(links).toEqual(wire.links);
  expect(graph.r.position).toBe(wire.bytes.length);
  const truncated = probe(modern, wire.bytes.subarray(0, -1));
  expect(() => read(truncated.graph)).toThrow(SaveError);
  return result;
}
