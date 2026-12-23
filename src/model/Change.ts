import type { StockKey } from './StockKey';
/** A valid new quantity addressed by storage record and item. */
export interface Change {
  /** Storage record number in the current save. */
  readonly id: number;
  /** Inventory key to update within that record. */
  readonly item: StockKey;
  /** Absolute quantity to write, including the result of any additions. */
  readonly value: number;
}
