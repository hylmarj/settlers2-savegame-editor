import type { EditableSave } from '../core/EditableSave';
import type { Change } from '../model/Change';
import { Container } from './Container';
import { snapshot } from './snapshot';
import { StockPatch } from './StockPatch';

/** RttR reader and writer. No caller receives a reference to the source bytes. */
export class RttrSave implements EditableSave {
  readonly edition = 'rttr';
  readonly world;
  private readonly file;
  private readonly data;
  /** Read the envelope and all nested definitions before publishing the map.
   * @param bytes - Original SAV bytes, compressed or uncompressed.
   */
  constructor(bytes: Uint8Array) {
    this.file = new Container(new Uint8Array(bytes));
    this.data = snapshot(this.file);
    this.world = this.data.world;
  }
  /** Apply the batch, retain compression and re-open the complete result.
   * @param changes - Requested absolute displayed amounts.
   * @returns Verified copy with the original lobby, settings and file version.
   * @example game.export([{id: building.id,item:'boards',value:100}]);
   */
  export(changes: readonly Change[]) {
    const plan = new StockPatch(this.data, this.file.raw, changes);
    const file = this.file.encode(plan.apply());
    const reopened = new RttrSave(file);
    plan.verify(reopened.file.raw);
    return file;
  }
}
