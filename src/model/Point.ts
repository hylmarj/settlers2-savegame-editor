/** Zero-based column and row on the staggered game grid. */
export interface Point {
  /** Zero-based column, increasing to the right. */
  readonly x: number;
  /** Zero-based row, increasing downwards. */
  readonly y: number;
}
