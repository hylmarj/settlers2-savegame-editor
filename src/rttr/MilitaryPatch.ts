import type { MilitaryChange } from '../model/MilitaryChange';
import type { MilitaryBuilding } from '../model/MilitaryBuilding';
import type { Container } from './Container';
import type { snapshot } from './snapshot';
import type { MilitaryRecord, MilitarySite } from './MilitaryRecord';
import { MilitaryEvents } from './MilitaryEvents';
import { SnapshotEdits, requireEdit } from './SnapshotEdits';
import { soldierRanks, passiveBytes } from './layout';

/** Recheck a complete rank vector before allocating or touching any object IDs.
 * @param post - Immutable limits and occupied places from the reader.
 * @param ranks - Absolute target counts from private to general.
 * @returns The new size of the passive troop vector.
 */
function checkRanks(post: MilitaryBuilding, ranks: readonly number[]) {
  requireEdit(post.editableRanks && Array.isArray(ranks) && ranks.length === 5);
  let count = 0;
  for (let rank = 0; rank < 5; rank++) {
    const n = ranks[rank]!;
    requireEdit(Number.isInteger(n) && n >= 0 && n <= post.rankLimits![rank]!);
    count += n;
  }
  requireEdit(count >= 1 && count + post.reserved! <= post.capacity);
  return count;
}

/** Compose garrison replacements and owner deltas before any stock is changed.
 * The UI supplies only absolute quantities and game IDs, never file positions.
 */
export class MilitaryPatch {
  readonly edits = new SnapshotEdits();
  readonly deltas = new Map<number, number>();
  private readonly events: MilitaryEvents;
  private nextObject: number;
  private difference = 0;
  /** Validate one combined set of posts against the original graph.
   * @param data - Parsed snapshot and owner total locations.
   * @param file - The source container with the original simulation frame.
   * @param changes - At most one request per post.
   */
  constructor(
    private readonly data: ReturnType<typeof snapshot>,
    private readonly file: Container,
    changes: readonly MilitaryChange[],
  ) {
    const raw = file.raw;
    const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
    const lastId = view.getUint32(data.counter);
    this.nextObject = lastId;
    this.events = new MilitaryEvents(data.timers, view, file.frame, this.edits);
    const seen = new Set<number>();
    // Allocate object and timer IDs in game order regardless of UI click order.
    for (const change of [...changes].sort((a, b) => a.id - b.id)) {
      const site = data.military.get(change.id);
      requireEdit(site && !seen.has(change.id));
      seen.add(change.id);
      this.update(site, change);
    }
    if (this.difference) this.edits.integer(8, data.objects + this.difference);
    if (lastId !== this.nextObject) this.edits.integer(data.counter, this.nextObject);
    this.events.finish();
  }
  /** Accumulate a change to the same player-wide counter used by warehouse edits.
   * @param owner - Lobby slot, not the visible order of players.
   * @param index - Goods or job index in the snapshot inventory.
   * @param delta - Signed difference for the selected post.
   * @returns Nothing. The warehouse plan checks the combined unsigned result.
   */
  private add(owner: number, index: number, delta: number) {
    if (!delta) return;
    const at = this.data.totals.get(owner)! + index * 4;
    this.deltas.set(at, (this.deltas.get(at) ?? 0) + delta);
  }
  /** Replace the resident list only when every original definition was validated
   * as a self-contained soldier. Entries are sorted by rank and then by ID.
   * @param record - Addresses and IDs of the original residents.
   * @param ranks - Five checked target quantities.
   * @param count - Total number of soldiers represented by those quantities.
   * @returns Nothing. Both figure IDs and object counts are reserved here.
   */
  private replaceTroops(record: MilitaryRecord, ranks: readonly number[], count: number) {
    const { residents, start, end } = record;
    const size = passiveBytes(this.data.version >= 14);
    const list = new Uint8Array(1 + size * count);
    list[0] = count;
    const view = new DataView(list.buffer);
    // Keep every existing ID that fits. Removed IDs remain below the high-water mark.
    const ids = residents.slice(0, count).sort((a, b) => a - b);
    while (ids.length < count) ids.push(++this.nextObject);
    let index = 0;
    for (const [rank, n] of ranks.entries()) {
      for (let j = 0; j < n; j++) {
        const at = 1 + index * size;
        const id = ids[index]!;
        // Idle records have identical home and location. Keep movement metadata
        // for surviving figures and use the first resident as the new figure template.
        const old = Math.max(0, residents.indexOf(id));
        const source = start + 1 + old * size;
        list.set(this.file.raw.subarray(source, source + size), at);
        view.setUint32(at, id);
        list[at + 25] = 21 + rank;
        list[at + size - 7] = 3 + rank;
        view.setUint16(at + size - 2, 65535 ^ 12 ^ id);
        index++;
      }
    }
    this.difference += count - residents.length;
    this.edits.replace(start, end - start, list);
  }
  /** Change the rank distribution and aggregate job counts as one operation.
   * @param site - Post paired with its validated wire layout.
   * @param ranks - Desired rank distribution.
   * @returns True when the resident list changes.
   */
  private roster({ building, record }: MilitarySite, ranks: readonly number[]) {
    const count = checkRanks(building, ranks);
    const deltas = ranks.map((value, i) => value - building.ranks![i]!);
    if (!deltas.some(Boolean)) return false;
    deltas.forEach((delta, i) =>
      this.add(record.owner, this.data.keys.indexOf(soldierRanks[i]!), delta),
    );
    this.replaceTroops(record, ranks, count);
    return true;
  }
  /** Apply a coin balance only after accounting for reserved deliveries.
   * @param site - Home inventory and offset of the coin byte.
   * @param coins - Absolute amount requested by the caller.
   * @returns The change in stock, used by the search timer.
   */
  private balance({ record, building: b }: MilitarySite, coins: number) {
    if (coins === b.coins) return 0;
    requireEdit(
      b.editableCoins &&
        Number.isInteger(coins) &&
        coins >= 0 &&
        coins + record.incomingCoins <= b.coinCapacity!,
    );
    this.edits.replace(record.header + 1, 1, Uint8Array.of(coins));
    const delta = coins - b.coins!;
    this.add(record.owner, this.data.keys.indexOf('coins'), delta);
    return delta;
  }
  /** Validate stock and acceptance independently. A coin on order already
   * claims a slot. Its destination is never rewritten by this editor.
   * @param site - Registered post with verified capacities.
   * @param change - Requested quantities and optional delivery policy.
   * @returns Nothing. A changed post is reconciled with its promotion and supply timers.
   */
  private update(site: MilitarySite, change: MilitaryChange) {
    const { record, building: b } = site;
    const coins = change.coins === undefined ? b.coins! : change.coins;
    const enabled = change.acceptsCoins === undefined ? b.acceptsCoins! : change.acceptsCoins;
    const delta = this.balance(site, coins);
    if (enabled !== b.acceptsCoins) {
      requireEdit(b.editableDelivery && typeof enabled === 'boolean');
      this.edits.replace(record.header + 2, 1, Uint8Array.of(enabled ? 0 : 1));
    }
    const changedRanks = change.ranks !== undefined && this.roster(site, change.ranks);
    if (!delta && enabled === b.acceptsCoins && !changedRanks) return;
    const available = (change.ranks ?? b.ranks!).some(
      (n, i) => n > 0 && i < this.file.options.maxRank,
    );
    const search =
      enabled && coins + record.incomingCoins < b.coinCapacity! && (!b.acceptsCoins || delta < 0);
    this.events.update(record, search, coins > 0 && available, coins === 0);
  }
}
