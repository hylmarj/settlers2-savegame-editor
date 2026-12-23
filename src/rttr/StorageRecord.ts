import type { Building } from '../model/Building';
/** A warehouse definition and the start of its array in the decompressed snapshot. */
export interface StorageRecord {
  /** Immutable metadata exposed to the UI. */
  readonly building: Building;
  /** Offset of the first visual quantity, relative to VER. */
  readonly start: number;
}
