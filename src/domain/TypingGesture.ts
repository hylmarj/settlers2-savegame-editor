import type { ItemId } from '../model/ItemId';
import type { InventoryDraft } from './InventoryDraft';

/** The revision immediately before typing began in a particular field. */
export interface TypingGesture {
  /** Field receiving consecutive input events. */
  readonly item: ItemId;
  /** Snapshot restored when the user undoes this gesture. */
  readonly before: InventoryDraft;
}
