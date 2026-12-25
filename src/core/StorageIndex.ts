import { readReserve, supplyReserve } from './goldReserve';
import type { DosEdits } from './DosEdits';
import type { StockKey } from '../model/StockKey';
import type { Building } from '../model/Building';
import type { Inventory } from '../model/Inventory';
import { itemIds } from '../model/items';
import type { BinaryReader } from './BinaryReader';
import { DosTables } from './DosTables';
import type { RecordTable } from './RecordTable';
import { SaveError } from './SaveError';
import { goldStockKeys, stockOffsets, type GoldStockKey } from './stockOffsets';
import type { TransportNetwork } from './TransportNetwork';

const FREE = 0xffff;
const kinds = new Map<number, Building['type']>([
  [22, 'warehouse'],
  [23, 'harbor'],
  [24, 'hq'],
]);

/** Immutable public data backed by a private index of permitted record addresses. */
export class StorageIndex {
  /** Write allowlist keyed by inventory slot. A disputed tile removes every valid claimant. */
  private readonly buildings = new Map<number, Building>();

  /**
   * Restrict subsequent address lookups to already validated records.
   * @param table - Inventory table whose allocation was checked by RecordTable.
   * @param structures - Table containing HQ defence settings behind verified backlinks.
   */
  private constructor(
    private readonly table: RecordTable,
    private readonly structures: RecordTable,
  ) {}

  /**
   * Join every active inventory to its structure and flag. A caller that also
   * needs military records can pass the layout it already read.
   * @param reader - Source for inventory fields, after roads if tables are omitted.
   * @param network - Verified map dimensions and indexed entrances.
   * @param tables - Shared layout, read from the cursor when omitted.
   * @returns Index of all unambiguous storage records in file order.
   * @throws SaveError on a bad layout or if no verified building is available.
   */
  static read(
    reader: BinaryReader,
    network: TransportNetwork,
    tables = new DosTables(reader),
  ): StorageIndex {
    const index = new StorageIndex(tables.inventories, tables.structures);
    index.collect(reader, network);
    return index;
  }

  /**
   * Enumerate verified records without assuming that headquarters come first.
   * @returns Frozen array ordered by storage slot.
   */
  list(): readonly Building[] {
    return Object.freeze([...this.buildings.values()]);
  }

  /**
   * Count occupied records excluded by the checks on links, stock and location.
   * @returns Number of unusable records, excluding free slots.
   */
  skipped(): number {
    return this.table.used - this.buildings.size;
  }

  /**
   * Resolve a caller-supplied storage identifier against the allowlist.
   * @param id - Stable storage identifier from the open save.
   * @returns Verified building and original quantities.
   * @throws SaveError for a free, skipped or unknown slot.
   */
  get(id: number): Building {
    const building = this.buildings.get(id);
    if (!building) throw new SaveError('invalidChange');
    return building;
  }

  /**
   * Obtain an absolute write address only for a verified building and item.
   * @param id - Storage slot in this save.
   * @param item - Editable key, never a caller-provided byte offset.
   * @returns Absolute address of a two-byte quantity.
   * @throws SaveError for an unknown key or unverified building.
   */
  address(id: number, item: StockKey): number {
    if (typeof item !== 'string' || !Object.hasOwn(stockOffsets, item))
      throw new SaveError('invalidChange');
    return this.table.at(this.get(id).id) + stockOffsets[item as GoldStockKey];
  }

  /**
   * Resolve a reserve address exclusively through the original storage index.
   * @param id - Verified inventory slot.
   * @param item - Validated field key.
   * @param value - Requested stock excluding defenders.
   * @param transaction - Transaction containing the new inventory word.
   * @returns Nothing. Non-HQ fields never receive a structure edit.
   */
  stageReserve(id: number, item: StockKey, value: number, transaction: DosEdits): void {
    const building = this.get(id);
    if (building.hqReserve)
      supplyReserve(building, this.structures.at(building.buildingId), item, value, transaction);
  }

  /**
   * Join the table links and exclude all otherwise valid buildings on each disputed tile.
   * A backlink identifies a unique storage slot, so every successful join
   * requires a different occupied structure even when coordinates collide.
   * @param reader - Bounded source for absolute field lookups.
   * @param network - Entrance lookup and map dimensions.
   * @returns Nothing. Populates the index in storage record order.
   * @throws SaveError on contradictory counts or if no editable building remains.
   */
  private collect(reader: BinaryReader, network: TransportNetwork): void {
    const { structures } = this;
    const firstAtTile = new Map<number, number>();
    let assigned = 0;
    let linked = 0;
    for (let id = 0; id < this.table.capacity; id++) {
      const buildingId = reader.word(this.table.at(id) + 138);
      if (buildingId === FREE) continue;
      assigned++;
      if (buildingId >= structures.capacity) continue;
      const at = structures.at(buildingId);
      const building = this.resolve(reader, network, id, buildingId, at);
      if (!building) continue;
      linked++;
      const tile = building.y * network.width + building.x;
      const other = firstAtTile.get(tile);
      if (other !== undefined) {
        // Keep the first claim so a third occupant cannot reclaim this tile.
        this.buildings.delete(other);
        continue;
      }
      firstAtTile.set(tile, id);
      this.buildings.set(id, building);
    }
    if (assigned !== this.table.used || linked > structures.used)
      throw new SaveError('inconsistent');
    if (!this.buildings.size) throw new SaveError('empty');
  }

  /**
   * Resolve one bidirectional link and move from the entrance flag to the
   * building one row northwest on the staggered, wrapping game grid.
   * @param reader - Bounded source of record fields.
   * @param network - Map and valid flag metadata.
   * @param id - Inventory index from the outer table.
   * @param buildingId - Corresponding structure index.
   * @param at - Absolute address of that structure.
   * @returns A frozen building or undefined for an unsupported type, invalid link, owner mismatch or empty sentinel record.
   */
  private resolve(
    reader: BinaryReader,
    network: TransportNetwork,
    id: number,
    buildingId: number,
    at: number,
  ): Building | undefined {
    const type = kinds.get(reader.byte(at));
    if (!type || reader.word(at + 16) !== id) return undefined;
    const position = network.buildingSite(reader.word(at + 1), reader.byte(at + 3));
    if (!position) return undefined;
    const stock = this.readInventory(reader, id);
    // Preserve the DOS blank-record guard even if the worker words contain stale data.
    if (itemIds.every((key) => stock[key] === FREE)) return undefined;
    const guards = type === 'hq' ? readReserve(reader, at) : {};
    return Object.freeze({ id, buildingId, type, ...position, stock, ...guards });
  }

  /**
   * Read goods, workers, ranks and donkeys without interpreting bytes 122 to 137.
   * @param reader - Reader that already consumed the complete inventory table.
   * @param id - Allocated inventory index.
   * @returns Frozen quantities keyed independently of UI ordering.
   */
  private readInventory(reader: BinaryReader, id: number): Inventory {
    const at = this.table.at(id);
    const fields = {} as Record<GoldStockKey, number>;
    for (const item of goldStockKeys) fields[item] = reader.word(at + stockOffsets[item]);
    return Object.freeze(fields);
  }
}
