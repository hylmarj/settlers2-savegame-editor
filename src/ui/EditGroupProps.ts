import type { Building } from '../model/Building';
import type { EditableSave } from '../core/EditableSave';
import type { Entry } from '../domain/Entry';

/** Only the changed group needs to redraw when typing in the inventory. */
export interface EditGroupProps {
  /** Detected format determines which product names to display. */
  readonly edition: EditableSave['edition'];
  /** Original stock and guard settings for this group. */
  readonly building: Building;
  /** Localized owner, building and position. */
  readonly label: string;
  /** Changes from a single immutable inventory draft. */
  readonly entries: readonly Entry[];
  /** Initial display preference until the user toggles the group manually. */
  readonly expandedByDefault: boolean;
  /** Navigate to the selected quantity. */
  readonly select: (entry: Entry) => void;
}
