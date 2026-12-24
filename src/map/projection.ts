import type { Point } from '../model/Point';
import type { MapWorld } from './RoadMapProps';

/** Shared SVG units for path fitting and the grid used to place marker labels. */
export const frame = { width: 416, height: 240 } as const;
const margin = 22;
const rowPitch = 0.77;

/**
 * The game offsets alternate rows by half a cell to form a triangular grid.
 * @param point - Unprojected position, measured in whole map cells.
 * @returns Horizontal coordinate before viewport scaling.
 */
function column(point: Point): number {
  return point.x + (point.y % 2) / 2;
}

/**
 * Fit the occupied area instead of showing the entire empty map. A minimum
 * extent keeps small settlements readable and gives solitary buildings a finite
 * scale. The input world is immutable, so the closure is reusable for every layer.
 * @param world - A decoded world with at least one editable building.
 * @returns A projection from staggered game cells to coordinates in the SVG.
 * @example const at = makeProjection(world); const entrance = at(flag);
 */
export function makeProjection(world: MapWorld): (point: Point) => Point {
  let left = world.width,
    right = 0,
    top = world.height,
    bottom = 0;
  /** Expand the bounds without creating a copy of the full road network.
   * @param point - Coordinate of a flag, a building or a bend in a road.
   * @returns Nothing. Updates the four running bounds in place.
   */
  function extend(point: Point): void {
    const x = column(point);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, point.y);
    bottom = Math.max(bottom, point.y);
  }
  world.buildings.forEach(extend);
  world.flags.forEach(extend);
  for (const road of world.roads) road.points.forEach(extend);
  const scale = Math.min(
    (frame.width - 2 * margin) / Math.max(right - left, 12),
    (frame.height - 2 * margin) / Math.max(bottom - top, 12) / rowPitch,
  );
  return (point) => ({
    x: frame.width / 2 + (column(point) - (left + right) / 2) * scale,
    y: frame.height / 2 + (point.y - (top + bottom) / 2) * scale * rowPitch,
  });
}
