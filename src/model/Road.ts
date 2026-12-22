import type { Point } from './Point';
/** A road with its endpoints and intermediate coordinates. */
export interface Road {
  /** Player index shared by the two endpoint flags. */
  readonly owner: number;
  /** Ordered path from the first flag to the last, including both endpoints. */
  readonly points: readonly Point[];
}
