import type { Cursor } from './Cursor';

/** Traversal operations available to decoders of nested game entities. */
export interface GraphPort {
  /** The shared cursor always points at the next unread field. */
  readonly r: Cursor;
  /** Layout with the leather add-on fields, even when disabled in the lobby. */
  readonly modern: boolean;
  /** Read a reference or the first inline definition of this object.
   * @param expected - Implicit wire type if the current field prescribes one.
   * @returns The object ID or zero for a null pointer.
   */
  object(expected?: number): number;
  /** Read the next event and any first definition of its owner.
   * @returns Nothing. Subsequent occurrences are references.
   */
  event(): void;
  /** Consume a variable-sized object collection.
   * @param expected - Implicit wire type shared by all entries.
   * @returns The referenced object IDs.
   */
  list(expected?: number): number[];
}
