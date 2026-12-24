import type { Point } from '../model/Point';
import type { MapWorld } from './RoadMapProps';

/**
 * Format a point for an SVG path. Rounding happens only after projection and
 * keeps long routes small without changing the saved coordinates.
 * @param point - Position in SVG units.
 * @returns The coordinate pair for a move or line command.
 */
function pair(point: Point): string {
  return point.x.toFixed(2) + ' ' + point.y.toFixed(2);
}

/**
 * Join paths by owner to keep the DOM small even on maps with many roads.
 * A step across a wrapping boundary starts a new subpath, otherwise it would
 * draw a line all the way across the map.
 * @param world - Decoded network with ordered path points.
 * @param project - The same projection used to place the markers.
 * @returns One path per player with at least one road.
 */
export function roadPaths(world: MapWorld, project: (p: Point) => Point): Map<number, string> {
  const paths = new Map<number, string>();
  for (const road of world.roads) {
    let path = paths.get(road.owner) ?? '';
    let last: Point | undefined;
    for (const point of road.points) {
      const connected =
        last &&
        Math.abs(last.x - point.x) <= world.width / 2 &&
        Math.abs(last.y - point.y) <= world.height / 2;
      path += (connected ? 'L' : 'M') + pair(project(point));
      last = point;
    }
    paths.set(road.owner, path);
  }
  return paths;
}

/**
 * Draw each flag as a dot using a short round-capped segment. A single SVG
 * path per player replaces potentially thousands of separate circles.
 * @param world - Decoded world containing occupied flag records.
 * @param project - Shared transform from cells to drawing coordinates.
 * @returns A path per player containing one independent dot for each flag.
 */
export function flagPaths(world: MapWorld, project: (p: Point) => Point): Map<number, string> {
  const paths = new Map<number, string>();
  for (const flag of world.flags) {
    const dot = 'M' + pair(project(flag)) + 'h0.01';
    paths.set(flag.owner, (paths.get(flag.owner) ?? '') + dot);
  }
  return paths;
}
