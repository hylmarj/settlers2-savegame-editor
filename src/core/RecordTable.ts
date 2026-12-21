import type { BinaryReader } from './BinaryReader';
import { SaveError } from './SaveError';

/** A checked view of one fixed-stride table inside the transport file. */
export class RecordTable {
  /**
   * Only read() constructs a table after checking both dimensions and byte length.
   * @param offset - Offset of the first data record.
   * @param stride - Byte width of one record, including unused fields.
   * @param capacity - Allocated record slots, including holes.
   * @param used - Occupied slots according to the file header.
   */
  private constructor(
    private readonly offset: number,
    private readonly stride: number,
    readonly capacity: number,
    readonly used: number,
  ) {}

  /**
   * Consume the 34-byte header and the body of a single table. Validate the
   * declared size using ordinary number arithmetic, without 32-bit wraparound.
   * @param reader - Reader positioned at the table header.
   * @param stride - Record size specified by the DOS 1.51 layout.
   * @returns A table whose valid record addresses are inside the original file.
   * @throws SaveError on a bad descriptor or incomplete body.
   * @example const inventories = RecordTable.read(reader,141);
   */
  static read(reader: BinaryReader, stride: number): RecordTable {
    const start = reader.take(34);
    const capacity = reader.dword(start);
    const maximum = reader.dword(start + 4);
    const used = reader.dword(start + 16);
    const size = reader.dword(start + 30);
    if (capacity === 0 || capacity > maximum || used > capacity)
      throw new SaveError('inconsistent');
    if (reader.dword(start + 12) !== stride || reader.word(start + 28) !== 1)
      throw new SaveError('format');
    if (capacity * stride !== size) throw new SaveError('inconsistent');
    return new RecordTable(reader.take(size), stride, capacity, used);
  }

  /**
   * Resolve a slot index without permitting it to address the next table.
   * @param id - Zero-based record number, regardless of occupancy.
   * @returns Absolute start of the corresponding record.
   * @throws SaveError when the record is outside the allocation.
   */
  at(id: number): number {
    if (!Number.isInteger(id) || id < 0 || id >= this.capacity) throw new SaveError('inconsistent');
    return this.offset + this.stride * id;
  }
}
