import type { MilitaryBuilding } from '../model/MilitaryBuilding';
import type { InventoryDraft } from './InventoryDraft';

/** One undo restores a warehouse or every garrison affected by one user command. */
export type UndoEntry = InventoryDraft | { readonly posts: readonly MilitaryBuilding[] };
