import type { RankReserve } from '../model/HeadquartersReserve';
import type { StockKey } from '../model/StockKey';
import type { BinaryReader } from './BinaryReader';
import type { Building } from '../model/Building';
import type { DosEdits } from './DosEdits';
import { reserveIncrease } from '../domain/reserveIncrease';

// Structure offsets are independent of the order of the inventory fields.
const offsets = { privates: 20, corporals: 21, sergeants: 22, officers: 23, generals: 24 } as const;

/**
 * Read the per-rank guard settings on an already verified DOS headquarters.
 * A zero byte disables the reserve for that rank. Skipping those entries
 * preserves the simple stock model when a building has no reserve.
 * @param reader - Bounded reader over the original transport file.
 * @param at - Start of the headquarters structure, not its inventory.
 * @returns Immutable quotas and assigned guards, or an empty object.
 */
export function readReserve(reader: BinaryReader, at: number): Pick<Building, 'hqReserve'> {
  const reserve: Partial<Record<StockKey, RankReserve>> = {};
  for (const key of Object.keys(offsets) as (keyof typeof offsets)[]) {
    const packed = reader.byte(at + offsets[key]);
    if (packed) reserve[key] = Object.freeze({ assigned: packed & 15, target: packed >>> 4 });
  }
  return Object.keys(reserve).length ? { hqReserve: Object.freeze(reserve) } : {};
}

/**
 * Complete any missing defence quota in the same transaction as the stock
 * word. A single defender is not a universal correction. The quota may be
 * zero, already filled or several guards short.
 * @param building - Original building resolved through both storage links.
 * @param at - Checked structure address belonging to this inventory.
 * @param item - Validated inventory key.
 * @param value - Requested free stock after the edit.
 * @param transaction - Byte plan shared by inventory and garrison writes.
 * @returns Nothing. Only the assigned nibble can change.
 */
export function supplyReserve(
  building: Building,
  at: number,
  item: StockKey,
  value: number,
  transaction: DosEdits,
): void {
  const extra = reserveIncrease(building, item, value);
  if (!extra) return;
  const { assigned, target } = building.hqReserve![item]!;
  transaction.bytes.set(
    at + offsets[item as keyof typeof offsets],
    (target << 4) | (assigned + extra),
  );
}
