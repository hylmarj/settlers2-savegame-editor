import type { DosEdits } from './DosEdits';
import type { DosTables } from './DosTables';

const FREE = 0xffff;
const COIN = 15;

/** Index the DOS request queue by destination flag. A coin can still be
 * waiting for dispatch or it can already be in the transport network.
 * Only the former is withdrawn when the player disables new deliveries.
 */
export class GoldCoinOrders {
  /** All active coin order slots by destination, including malformed requests. */
  private readonly slots = new Map<number, number[]>();
  /** A corrupt allocation cursor must never be reused to delete a request. */
  private readonly consistent: boolean;
  private readonly canRelease: boolean;

  /**
   * Count occupied entries of every job type and validate the free cursor
   * and the high-water mark separately from individual order links.
   * @param tables - Shared layout belonging to the currently decoded TRANS.
   */
  constructor(private readonly tables: DosTables) {
    const { reader, orders } = tables;
    let used = 0;
    let firstFree = orders.capacity;
    let last = 0;
    for (let slot = 0; slot < orders.capacity; slot++) {
      const at = orders.at(slot);
      const flag = reader.word(at);
      if (flag === FREE) {
        firstFree = Math.min(firstFree, slot);
        continue;
      }
      used++;
      last = slot;
      if (reader.byte(at + 4) !== 255 || reader.byte(at + 5) !== COIN) continue;
      const list = this.slots.get(flag) ?? [];
      list.push(slot);
      this.slots.set(flag, list);
    }
    const header = orders.at(0) - 34;
    this.consistent = used === orders.used;
    this.canRelease = reader.dword(header + 20) === firstFree && reader.dword(header + 24) === last;
  }

  /**
   * Follow both ends of a dispatched shipment. Neither an unassigned order
   * with a shipment nor an order pointing at someone else's coin is valid.
   * @param slot - Active request index.
   * @param at - Start of the request in the order table.
   * @returns Whether the request has the precise links expected for its state.
   */
  private linked(slot: number, at: number): boolean {
    const { reader, goods } = this.tables;
    const state = reader.byte(at + 3);
    const shipment = reader.word(at + 6);
    if (state === 1) return shipment === FREE;
    if (state !== 3 || shipment >= goods.capacity) return false;
    const cargo = goods.at(shipment);
    return reader.byte(cargo) === COIN && reader.word(cargo + 5) === slot;
  }

  /**
   * Confirm packed order counts independently of the structure and separate
   * direct requests from those linked to a harbor. Keep harbor routes intact.
   * @param structure - Start of a verified military structure.
   * @param owner - Current garrison and entrance owner.
   * @returns The request balance, or undefined if any claim is ambiguous.
   */
  balance(structure: number, owner: number) {
    const { reader, orders } = this.tables;
    const list = this.slots.get(reader.word(structure + 1)) ?? [];
    const count = list.length;
    if (
      !this.consistent ||
      reader.byte(structure + 4) !== count ||
      reader.byte(structure + 16) >> 4 !== count
    )
      return;
    let waiting = 0;
    let direct = true;
    for (const slot of list) {
      const at = orders.at(slot);
      if (reader.byte(at + 11) !== owner || !this.linked(slot, at)) return;
      if (reader.byte(at + 3) === 1) {
        waiting++;
        if (reader.word(at + 8) !== FREE) direct = false;
      }
    }
    return { count, waiting, cancel: waiting === 0 || (this.canRelease && direct) };
  }
}

/**
 * Withdraw the selected posts' direct requests. Eligibility was checked on
 * import. Keep assigned shipments and all non-coin requests byte identical.
 * Recompute both allocator cursors once for the complete batch, in file order.
 * @param tables - Immutable original transport records.
 * @param flags - Entrances disabling delivery with cancellable orders.
 * @param edits - Combined storage and military transaction.
 * @returns Nothing. Only the released records and allocation fields are staged.
 */
export function cancelGoldOrders(
  tables: DosTables,
  flags: ReadonlySet<number>,
  edits: DosEdits,
): void {
  const { reader, orders } = tables;
  let used = 0;
  let firstFree = orders.capacity;
  let last = 0;
  for (let slot = 0; slot < orders.capacity; slot++) {
    const at = orders.at(slot);
    const flag = reader.word(at);
    if (
      flags.has(flag) &&
      reader.byte(at + 3) === 1 &&
      reader.byte(at + 4) === 255 &&
      reader.byte(at + 5) === COIN
    ) {
      edits.word(at, FREE);
      for (let i = 2; i < 12; i++) edits.bytes.set(at + i, 0xce);
    } else if (flag !== FREE) {
      used++;
      last = slot;
      continue;
    }
    firstFree = Math.min(firstFree, slot);
  }
  const header = orders.at(0) - 34;
  edits.dword(header + 16, used);
  edits.dword(header + 20, firstFree);
  edits.dword(header + 24, last);
}
