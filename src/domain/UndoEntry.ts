import type { MilitaryBuilding } from '../model/MilitaryBuilding';
import type { InventoryDraft } from './InventoryDraft';

/** One undo restores all warehouses or garrisons affected by one command. */
export type UndoEntry =
  | InventoryDraft
  | { readonly stores: readonly InventoryDraft[] }
  | { readonly posts: readonly MilitaryBuilding[] };
