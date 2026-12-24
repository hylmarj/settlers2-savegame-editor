import type { Flag } from '../model/Flag';
import type { OwnedPoint } from '../model/OwnedPoint';
import type { Point } from '../model/Point';
import type { Road } from '../model/Road';
import type { BinaryReader } from './BinaryReader';
import { SaveError } from './SaveError';

const SIGNATURE = 11100;
const PLAYER_COUNT = 8;
// Bound browser allocations when an input declares many large, unusable paths.
const PATH_BUDGET = 65536;

/** Transient graph keyed by the original flag slots, including gaps in numbering. */
export class TransportNetwork {
  /** Usable entrances indexed by their original flag slots, preserving gaps. */
  private readonly byId = new Map<number, Flag>();
  /** Accepted roads in file order. Rejected roads still occupy bytes in the file. */
  private readonly paths: Road[] = [];
  /** Shared budget for intermediate points. The existing flag endpoints cost no points. */
  private remaining = PATH_BUDGET;

  /**
   * Start with an empty network inside the given map rectangle.
   * @param width - Number of columns for coordinate wrapping.
   * @param height - Number of rows for coordinate wrapping.
   */
  private constructor(
    readonly width: number,
    readonly height: number,
  ) {}

  /**
   * Read the transport header and both sparse arrays preceding the fixed tables.
   * @param reader - Cursor at the beginning of a TRANS file.
   * @returns Network containing only displayable flags and roads.
   * @throws SaveError when the transport layout cannot be established.
   */
  static read(reader: BinaryReader): TransportNetwork {
    const head = reader.take(18);
    const width = reader.word(head + 2),
      height = reader.word(head + 4);
    if (reader.word(head) !== SIGNATURE || !width || !height) throw new SaveError('format');
    const network = new TransportNetwork(width, height);
    network.readFlags(reader, reader.word(head + 6), reader.word(head + 12));
    network.readRoads(reader, reader.word(head + 8));
    return network;
  }

  /**
   * Resolve an entrance without relying on packed array order.
   * @param id - Original flag index encoded in a building descriptor.
   * @returns A valid entrance or undefined for a missing or unusable flag.
   */
  entrance(id: number): Flag | undefined {
    return this.byId.get(id);
  }

  /**
   * Move northwest from a verified entrance to its building. The staggered
   * grid shifts X on even rows, and either coordinate can wrap at an edge.
   * @param flag - Original entrance index stored in the structure.
   * @param owner - Current owner from the relevant storage or garrison record.
   * @returns Owned position or undefined for a missing or inconsistent entrance.
   */
  buildingSite(flag: number, owner: number): OwnedPoint | undefined {
    const entrance = this.entrance(flag);
    if (!entrance || entrance.owner !== owner) return undefined;
    const x = (entrance.x + this.width - (entrance.y % 2 === 0 ? 1 : 0)) % this.width;
    const y = (entrance.y + this.height - 1) % this.height;
    return { x, y, owner };
  }

  /**
   * Detach the display list from the sparse lookup table.
   * @returns Flags in original slot order with holes removed.
   */
  flags(): readonly Flag[] {
    return Object.freeze([...this.byId.values()]);
  }

  /**
   * Publish the graph after both transport arrays have been read.
   * @returns Immutable paths, including both endpoints of each road.
   */
  roads(): readonly Road[] {
    return Object.freeze(this.paths);
  }

  /**
   * Test the binary occupancy marker. Empty entries take just the marker.
   * @param reader - Cursor at the next flag or road marker.
   * @returns True when the record body follows.
   * @throws SaveError if an unknown marker prevents safe advancement.
   */
  private occupied(reader: BinaryReader): boolean {
    const marker = reader.word(reader.take(2));
    if (marker > 1) throw new SaveError('format');
    return marker === 1;
  }

  /**
   * Keep the original indices even if a destroyed flag leaves a two-byte hole.
   * @param reader - Cursor at the flag array.
   * @param capacity - Number of markers to consume.
   * @param expected - Occupied count, including invalid map coordinates.
   * @returns Nothing. Populates this network's entrance lookup.
   * @throws SaveError for zero capacity, malformed records or a mismatched flag count.
   */
  private readFlags(reader: BinaryReader, capacity: number, expected: number): void {
    if (!capacity) throw new SaveError('format');
    let count = 0;
    for (let id = 0; id < capacity; id++) {
      if (!this.occupied(reader)) continue;
      count++;
      const body = reader.take(36);
      const x = reader.word(body + 2),
        y = reader.word(body + 4),
        owner = reader.byte(body + 33);
      if (owner < PLAYER_COUNT && x < this.width && y < this.height) {
        this.byId.set(id, Object.freeze({ x, y, owner }));
      }
    }
    if (count !== expected) throw new SaveError('inconsistent');
  }

  /**
   * Consume all variable records even if a road is unsuitable for display.
   * @param reader - Cursor at the eight-byte road header.
   * @param capacity - Road allocation copied from the file header.
   * @returns Nothing. Stores drawable paths in record order.
   * @throws SaveError if the capacity or occupancy disagrees or a road is malformed.
   */
  private readRoads(reader: BinaryReader, capacity: number): void {
    const head = reader.take(8);
    if (reader.word(head) !== capacity) throw new SaveError('inconsistent');
    let count = 0;
    for (let i = 0; i < capacity; i++) {
      if (!this.occupied(reader)) continue;
      count++;
      const body = reader.take(14);
      const from = this.byId.get(reader.word(body + 2));
      const to = this.byId.get(reader.word(body + 4));
      const steps = reader.word(body + 12);
      const start = reader.take(4 * steps);
      if (from && to && from.owner === to.owner) this.addPath(reader, start, steps, from, to);
    }
    if (count !== reader.word(head + 2)) throw new SaveError('inconsistent');
  }

  /**
   * Add a path only when its points fit both the map and the remaining budget.
   * @param reader - Source for the already bounded point data.
   * @param start - Absolute offset of the first intermediate coordinate.
   * @param steps - Number of intermediate coordinates.
   * @param from - Origin flag.
   * @param to - Destination flag of the same player.
   * @returns Nothing. Corrupt drawing data never grants inventory access.
   */
  private addPath(reader: BinaryReader, start: number, steps: number, from: Flag, to: Flag): void {
    if (steps > this.width + this.height || steps > this.remaining) return;
    const points: Point[] = [from];
    for (let i = 0; i < steps; i++) {
      const x = reader.word(start + 4 * i),
        y = reader.word(start + 4 * i + 2);
      if (x >= this.width || y >= this.height) return;
      points.push(Object.freeze({ x, y }));
    }
    points.push(to);
    this.remaining -= steps;
    this.paths.push(Object.freeze({ owner: from.owner, points: Object.freeze(points) }));
  }
}
