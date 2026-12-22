import type { Point } from '../model/Point';
import type { LabelPosition } from './LabelPosition';
import { frame } from './projection';

const initialRows = 6;

/**
 * Compare distances without taking a square root for every candidate.
 * @param a - First point in the drawing.
 * @param b - Second point in the same coordinate system.
 * @returns Squared Euclidean distance between the points.
 */
function squaredDistance(a: Point, b: Point): number {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
}

/**
 * Assign each marker its own fallback cell. Stable input order breaks ties when
 * a cluster of storage buildings projects onto the same few pixels.
 * @param anchors - Projected positions in the user-visible building order.
 * @param columns - Number of horizontal cells.
 * @param rows - Number of vertical cells. Rows times columns must cover all anchors.
 * @returns One reserved center for each building in the input order.
 */
function reserveCells(anchors: readonly Point[], columns: number, rows: number): Point[] {
  const free = new Set(
    Array.from({ length: rows * columns }, (_, index) => ({
      x: (((index % columns) + 0.5) * frame.width) / columns,
      y: ((Math.floor(index / columns) + 0.5) * frame.height) / rows,
    })),
  );
  return anchors.map((anchor) => {
    let bestDistance = Infinity;
    let best = anchor;
    for (const candidate of free) {
      const distance = squaredDistance(anchor, candidate);
      if (distance < bestDistance) {
        best = candidate;
        bestDistance = distance;
      }
    }
    free.delete(best);
    return best;
  });
}

/**
 * A late record can be stranded on the opposite side of a full grid. Trade
 * reserved cells when the exchange reduces the combined squared distance.
 * Starting at the end gives those records the first chance to move closer.
 * Three sweeps cap the work at 59,700 pair comparisons for 200 buildings.
 * @param anchors - Projected building coordinates in display order.
 * @param centers - Unique reserved cells, one per building.
 * @returns Nothing. Only the cell assignments change, never the record order.
 */
function shortenLeaders(anchors: readonly Point[], centers: Point[]): void {
  for (let pass = 0; pass < 3; pass++) {
    for (let i = centers.length - 1; i > 0; i--) {
      for (let j = 0; j < i; j++) {
        const a = anchors[i]!,
          b = anchors[j]!;
        const first = centers[i]!,
          second = centers[j]!;
        const before = squaredDistance(a, first) + squaredDistance(b, second);
        const after = squaredDistance(a, second) + squaredDistance(b, first);
        if (after < before) {
          centers[i] = second;
          centers[j] = first;
        }
      }
    }
  }
}

/**
 * Place numbered labels over their anchors where possible. Reserving cells
 * before moving labels back to their true positions guarantees even a dense
 * harbor cluster can be selected. The grid grows for unusually large saves.
 * @param anchors - Building positions, already projected to SVG coordinates.
 * @returns Centers and original anchors in the same order, suitable for leader lines.
 * @example const positions = placeLabels(world.buildings.map(project));
 */
export function placeLabels(anchors: readonly Point[]): LabelPosition[] {
  const columns = Math.max(12, Math.ceil(Math.sqrt((anchors.length * frame.width) / frame.height)));
  const rows = Math.max(initialRows, Math.ceil(anchors.length / columns));
  const spacing = Math.min(frame.width / columns, frame.height / rows);
  const centers = reserveCells(anchors, columns, rows);
  if (rows > initialRows) shortenLeaders(anchors, centers);
  // Leave adjacent reserved cells usable even when the row pitch is fractional.
  const distance = (spacing - 0.1) ** 2;
  return anchors.map((anchor, index) => {
    const occupied = centers.some(
      (point, i) => i !== index && squaredDistance(point, anchor) < distance,
    );
    const center = occupied ? centers[index]! : anchor;
    centers[index] = center;
    return { anchor, center, radius: spacing * 0.39 };
  });
}

/**
 * Choose a corner that leaves room for both the compass and nearby labels.
 * If all corners are occupied the optional decoration is omitted.
 * @param positions - Final label positions, including any displaced markers.
 * @returns A free corner in SVG coordinates, or undefined on a crowded map.
 */
export function compassPosition(positions: readonly LabelPosition[]): Point | undefined {
  const edge = 30;
  const corners = [
    { x: edge, y: edge },
    { x: frame.width - edge, y: edge },
    { x: edge, y: frame.height - edge },
    { x: frame.width - edge, y: frame.height - edge },
  ];
  return corners.find((corner) =>
    positions.every(({ center }) => squaredDistance(center, corner) > 42 ** 2),
  );
}
