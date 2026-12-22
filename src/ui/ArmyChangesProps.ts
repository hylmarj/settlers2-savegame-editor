import type { ArmyRow } from '../app/ArmyRow';
import type { BuildingIndex } from '../app/BuildingIndex';

/** Read-only data for the player breakdown inside the scrollable review. */
export interface ArmyChangesProps {
  /** Supplies the localized player label for each owner. */
  readonly index: BuildingIndex;
  /** The same changes used to decide whether to show the heading advisory. */
  readonly rows: readonly ArmyRow[];
}
