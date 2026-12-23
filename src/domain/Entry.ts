import type { StockKey } from '../model/StockKey';

/** A row in the review panel, including incomplete edits that prevent export. */
export interface Entry {
  /** Storage record number, independent of the building's display order. */
  readonly id: number;
  /** Locale-independent key shared with the writer. */
  readonly item: StockKey;
  /** Quantity in the imported save. */
  readonly before: number;
  /** Proposed quantity, or null until the user supplies a valid integer. */
  readonly value: number | null;
}
