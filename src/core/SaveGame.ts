import type { EditableSave } from './EditableSave';
import type { Change } from '../model/Change';
import type { World } from '../model/World';
import { BinaryReader } from './BinaryReader';
import { TransportNetwork } from './TransportNetwork';
import { StorageIndex } from './StorageIndex';
import { PatchPlan } from './PatchPlan';

/**
 * Public boundary of the DOS 1.51 codec. A session owns its source bytes.
 * Each export starts from that snapshot, so undo, retries and later downloads
 * cannot accumulate hidden changes.
 * @example
 * const game = SaveGame.open(bytes);
 * const output = game.export([{id: 0, item: 'boards', value: 500}]);
 */
export class SaveGame implements EditableSave {
  /** DOS inventories always export to a TRANS file. */
  readonly edition = 'gold';
  /** Map data and verified inventories at the moment this file was opened. */
  readonly world: World;
  /** The source of all write coordinates, isolated from the public map. */
  private readonly storage: StorageIndex;

  /**
   * Decode an owned snapshot with a single forward pass over the layout.
   * @param source - Bytes owned by this session, never exposed to consumers.
   */
  private constructor(private readonly source: Uint8Array) {
    const reader = new BinaryReader(source);
    const network = TransportNetwork.read(reader);
    this.storage = StorageIndex.read(reader, network);
    this.world = Object.freeze({
      width: network.width,
      height: network.height,
      flags: network.flags(),
      roads: network.roads(),
      buildings: this.storage.list(),
      skipped: this.storage.skipped(),
    });
  }

  /**
   * Parse one original TRANS file without retaining a writable caller view.
   * @param bytes - Entire file contents. A view into a larger buffer is valid.
   * @returns An isolated session containing immutable map and inventory data.
   * @throws SaveError for a malformed, incomplete or unsupported position.
   * @example const game = SaveGame.open(new Uint8Array(await file.arrayBuffer()));
   */
  static open(bytes: Uint8Array): SaveGame {
    return new SaveGame(new Uint8Array(bytes));
  }

  /**
   * Write a batch atomically, read the candidate back, and check its byte diff.
   * @param changes - Distinct targets addressed by storage ID and inventory key.
   * @returns A verified copy for download. Input and previous exports stay intact.
   * @throws SaveError for invalid edits, empty batches or verification failures.
   * @example const output = game.export([{id: 3, item: 'generals', value: 250}]);
   */
  export(changes: readonly Change[]): Uint8Array {
    const plan = new PatchPlan(this.storage, changes);
    const copy = plan.apply(this.source);
    plan.verify(this.source, copy, new SaveGame(copy).world);
    return copy;
  }
}
