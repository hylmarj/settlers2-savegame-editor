import type { BinaryReader } from './BinaryReader';
import { RecordTable } from './RecordTable';
import { SaveError } from './SaveError';

/**
 * Read the transport tables once, in wire order. Storage and garrison lookups
 * share the structure table but follow different backlinks and ownership rules.
 * Unused sections still need their bounds checked before either lookup.
 */
export class DosTables {
  /** Goods in transport, indexed by assigned orders. */
  readonly goods: RecordTable;
  /** Orders for goods and workers, including requests that have not shipped. */
  readonly orders: RecordTable;
  /** Structures of every kind, including construction sites. */
  readonly structures: RecordTable;
  /** Warehouse quantities are independent of active military garrisons. */
  readonly inventories: RecordTable;
  /** Finished military buildings, independent of warehouse military reserves. */
  readonly garrisons: RecordTable;
  /** First of eight player records, before any optional file suffix. */
  readonly players: number;

  /**
   * Consume the remaining layout after the variable-length road records.
   * @param reader - Reader positioned at the first fixed-width table.
   * @throws SaveError on a bad descriptor, unsupported inventory count or truncated tail.
   */
  constructor(readonly reader: BinaryReader) {
    this.goods = RecordTable.read(reader, 9);
    RecordTable.read(reader, 18);
    this.orders = RecordTable.read(reader, 12);
    reader.take(2);
    this.structures = RecordTable.read(reader, 28);
    this.inventories = RecordTable.read(reader, 141);
    if (this.inventories.capacity > 200) throw new SaveError('format');
    RecordTable.read(reader, 259);
    RecordTable.read(reader, 31);
    this.garrisons = RecordTable.read(reader, 13);
    RecordTable.read(reader, 36);
    reader.take(8929);
    for (const stride of [12, 170, 4]) RecordTable.read(reader, stride);
    this.players = reader.take(82578);
  }
}
