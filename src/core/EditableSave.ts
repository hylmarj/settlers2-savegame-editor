import type { MilitaryChange } from '../model/MilitaryChange';
import type { World } from '../model/World';
import type { Change } from '../model/Change';

/** The application consumes a world and a transaction, never format-specific offsets. */
export interface EditableSave {
  /** Format selected by the binary reader. */
  readonly edition: 'gold' | 'rttr';
  /** Immutable map, players and original stock. */
  readonly world: World;
  /** Rebuild a copy from this document's original bytes.
   * @param changes - Complete set of edits for one download.
   * @param military - Independent post edits included in the same transaction.
   * @returns A verified file in the source format.
   */
  export(changes: readonly Change[], military?: readonly MilitaryChange[]): Uint8Array;
}
