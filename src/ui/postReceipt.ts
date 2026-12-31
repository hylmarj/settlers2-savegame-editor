import type { EditorDocument } from '../app/EditorDocument';
import type { Entry } from '../domain/Entry';
import type { MilitaryChange } from '../model/MilitaryChange';

/** Bind a local selection or undo shortcut to one revision of both maps. */
export interface PostReceipt<T> {
  /** Information to show while the captured revision is current. */
  readonly value: T;
  /** Immutable post list replaced on every military edit, including undo. */
  readonly military: readonly MilitaryChange[];
  /** Immutable inventory list replaced when the user edits storage. */
  readonly inventory: readonly Entry[];
}

/**
 * Capture identities rather than copying the entire history or comparing values.
 * Returning to the same quantities by another command must not revive a shortcut.
 * @param doc - Open document owning the shared undo history.
 * @param value - Selection or feedback specific to the current control.
 * @returns A receipt valid until either draft is replaced.
 * @example const receipt = postReceipt(doc, plan.operation);
 */
export function postReceipt<T>(doc: EditorDocument, value: T): PostReceipt<T> {
  return { value, military: doc.session.military.changes, inventory: doc.session.entries };
}

/**
 * Check again at activation, since another command may arrive before the next render.
 * @param doc - Document about to receive a command.
 * @param receipt - Snapshot captured with the local selection or confirmation.
 * @returns True while both views still represent the captured revision.
 */
export function isLatestPostEdit(doc: EditorDocument, receipt: PostReceipt<unknown>): boolean {
  return (
    receipt.military === doc.session.military.changes && receipt.inventory === doc.session.entries
  );
}
