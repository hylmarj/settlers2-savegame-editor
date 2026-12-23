import type { EditableSave } from '../core/EditableSave';
import type { Building } from '../model/Building';
import type { StockSummary } from '../domain/StockSummary';

/** Stable, display-only inputs to one memoized directory row. */
export interface DirectoryRowProps {
  /** Select the warehouse vocabulary for material captions. */
  readonly edition: EditableSave['edition'];
  /** Verified building metadata and original inventory. */
  readonly building: Building;
  /** One-based marker number displayed on the map. */
  readonly number: number;
  /** Localized type and ordinal within the player's buildings. */
  readonly title: string;
  /** Player number and assumed relationship to the user. */
  readonly owner: string;
  /** Whether the inventory is currently active. */
  readonly selected: boolean;
  /** Material and army counts for this inventory revision. */
  readonly summary: StockSummary;
  /** Select a record by storage id, independent of display order. */
  readonly select: (id: number) => void;
}
