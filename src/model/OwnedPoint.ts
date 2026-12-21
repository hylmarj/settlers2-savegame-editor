import type { Point } from './Point';

/** A position attributed to one player on the game grid. */
export interface OwnedPoint extends Point {
  /** Zero-based player index in the open save. */
  readonly owner: number;
}
