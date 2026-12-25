import type { MilitaryChange } from '../model/MilitaryChange';
import type { Container } from './Container';
import type { snapshot } from './snapshot';
import type { MilitarySite } from './MilitaryRecord';
import { MilitaryEvents } from './MilitaryEvents';
import { SnapshotEdits, requireEdit } from './SnapshotEdits';
import { soldierRanks, passiveBytes } from './layout';

/** Recheck a complete rank vector before allocating or touching any object IDs.
 * @param site - Immutable limits, protected identities and occupied places from the reader.
 * @param ranks - Absolute target counts from private to general.
 * @returns The new size of the passive troop vector.
 */
function checkRanks(site: MilitarySite, ranks: readonly number[]) {
  const post = site.building;
  requireEdit(post.editableRanks && Array.isArray(ranks) && ranks.length === 5);
  let count = 0;
  for (let rank = 0; rank < 5; rank++) {
    const n = ranks[rank]!;
    requireEdit(
      Number.isInteger(n) && n >= site.protectedIds[rank]!.length && n <= post.rankLimits![rank]!,
    );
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
  /** Match the engine comparator. For a given rank the unarmored soldiers
   * come first. Equipped residents keep both their original ID and their rank.
   * @param site - Verified post with the original protected IDs at each rank.
   * @param ranks - Absolute target counts including equipped residents.
   * @param count - Total number of residents required after the edit.
   * @returns One ordered ID array per rank. Removed IDs remain retired.
   */
  private rosterIds(site: MilitarySite, ranks: readonly number[], count: number) {
    const equipped = new Set(site.protectedIds.flat());
    const available = site.record.residents
      .filter((id) => !equipped.has(id))
      .slice(0, count - equipped.size)
      .sort((a, b) => a - b);
    while (available.length < count - equipped.size) available.push(++this.nextObject);
    return ranks.map((n, rank) => {
      const protectedIds = [...site.protectedIds[rank]!].sort((a, b) => a - b);
      return available.splice(0, n - protectedIds.length).concat(protectedIds);
    });
  }
  /** Replace a fully validated vector of self-contained soldiers. New soldiers
   * inherit movement and home metadata, but never a template soldier's armor.
   * @param site - Original residents, private wire boundaries and protected IDs.
   * @param ranks - Five checked target quantities.
   * @param count - Total number of soldiers represented by those quantities.
   * @returns Nothing. Both figure IDs and object counts are reserved here.
   */
  private replaceTroops(site: MilitarySite, ranks: readonly number[], count: number) {
    const { residents, start, end } = site.record;
    const size = passiveBytes(this.data.version >= 14);
    const list = new Uint8Array(1 + size * count);
    list[0] = count;
    const view = new DataView(list.buffer);
    let at = 1;
    for (const [rank, ids] of this.rosterIds(site, ranks, count).entries()) {
      for (const id of ids) {
        const old = residents.indexOf(id);
        const source = start + 1 + Math.max(0, old) * size;
        list.set(this.file.raw.subarray(source, source + size), at);
        if (old < 0 && this.data.version >= 14) list[at + 35] = 0;
        view.setUint32(at, id);
        list[at + 25] = 21 + rank;
        list[at + size - 7] = 3 + rank;
        view.setUint16(at + size - 2, 65535 ^ 12 ^ id);
        at += size;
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
  private roster(site: MilitarySite, ranks: readonly number[]) {
    const { building, record } = site;
    const count = checkRanks(site, ranks);
    const deltas = ranks.map((value, i) => value - building.ranks![i]!);
    if (!deltas.some(Boolean)) return false;
    deltas.forEach((delta, i) =>
      this.add(record.owner, this.data.keys.indexOf(soldierRanks[i]!), delta),
    );
    this.replaceTroops(site, ranks, count);
    return true;
  }
  /** A pending shipment reserves storage and locks its destination's delivery
   * policy. Coin and armor flags have opposite meanings on disk.
   * @param site - Confirmed post and original on-site stock.
   * @param item - Supply to change. Armor requires the active add-on.
   * @param value - Absolute stock excluding any pending orders.
   * @param enabled - Desired policy. Omit to keep the current setting.
   * @returns The final balance, whether it changed and whether to resume searches.
   */
  private supply(
    site: MilitarySite,
    item: 'coins' | 'armor',
    value = site.building[item]!,
    enabled?: boolean,
  ) {
    const { record, building: b } = site;
    const original = b[item]!;
    const { policy, at, limit, editable, toggle } =
      item === 'coins'
        ? {
            policy: b.acceptsCoins!,
            at: record.header + 1,
            limit: b.coinCapacity! - record.incomingCoins,
            editable: b.editableCoins,
            toggle: b.editableDelivery,
          }
        : {
            policy: b.acceptsArmor!,
            at: record.armorOrder - 2,
            limit: b.armorCapacity! - record.incomingArmor,
            editable: b.editableArmor,
            toggle: b.editableArmorDelivery,
          };
    if (value !== original) {
      requireEdit(editable);
      requireEdit(Number.isInteger(value) && value >= 0 && value <= limit);
      this.edits.replace(at, 1, Uint8Array.of(value));
      this.add(record.owner, this.data.keys.indexOf(item), value - original);
    }
    const requested = enabled === undefined ? policy : enabled;
    if (requested !== policy) {
      requireEdit(toggle);
      requireEdit(typeof requested === 'boolean');
      this.edits.replace(
        at + 1,
        1,
        Uint8Array.of(Number(item === 'coins' ? !requested : requested)),
      );
    }
    return {
      stock: value,
      changed: value !== original || requested !== policy,
      search: requested && value < limit && (!policy || value < original),
    };
  }
  /** Plan the roster before supplies so both timer pairs see the final ranks.
   * Only the engine chooses which soldier to train or equip and charges the
   * corresponding inventory once that event fires.
   * @param site - Registered military post and original records.
   * @param change - Combined user targets for that post.
   * @returns Nothing. Validation errors discard the complete plan.
   */
  private update(site: MilitarySite, change: MilitaryChange) {
    const { record, building } = site;
    const changedRanks = change.ranks !== undefined && this.roster(site, change.ranks);
    const ranks = change.ranks ?? building.ranks!;
    const coins = this.supply(site, 'coins', change.coins, change.acceptsCoins);
    if (coins.changed || changedRanks) {
      const promote =
        coins.stock > 0 && ranks.some((n, i) => n > 0 && i < this.file.options.maxRank);
      this.events.update(record, coins.search, promote, coins.stock === 0);
    }
    if (building.armor === undefined) {
      requireEdit(change.armor === undefined && change.acceptsArmor === undefined);
      return;
    }
    const armor = this.supply(site, 'armor', change.armor, change.acceptsArmor);
    if (armor.changed || changedRanks) {
      const equip = armor.stock > 0 && ranks.some((n, i) => n > site.protectedIds[i]!.length);
      this.events.update(record, armor.search, equip, !equip, 'armor');
    }
  }
}
