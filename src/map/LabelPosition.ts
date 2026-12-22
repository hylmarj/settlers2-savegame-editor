import type { Point } from '../model/Point';

/** A marker retains its true anchor even if its label must move for legibility. */
export interface LabelPosition {
  /** Projected position of the building, measured in SVG units. */
  readonly anchor: Point;
  /** Collision-free center of the numbered marker, measured in SVG units. */
  readonly center: Point;
  /** Radius of the inner colored disk, excluding the focus ring. */
  readonly radius: number;
}
