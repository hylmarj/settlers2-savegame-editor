import { requireData } from './Cursor';
import type { Container } from './Container';
import type { Graph } from './Graph';
import type { MilitaryRecord, MilitarySite, SoldierRecord } from './MilitaryRecord';
import { passiveBytes, postTypes } from './layout';

/** Recognize a complete, quiet passive soldier. Active events or nested road
 * definitions make offsets variable. Such figures stay visible but cannot be rebuilt.
 * @param graph - Completed graph, including later backlinks to this soldier.
 * @param post - Home building and list boundaries.
 * @param soldier - Resolved inline definition, including ID and safety word.
 * @returns True only for healthy residents with no external links or pending movement.
 */
function independent(graph: Graph, post: MilitaryRecord, soldier: SoldierRecord) {
  const { start, end, job, shared } = soldier;
  const length = passiveBytes(graph.modern);
  if (shared || start < post.start || end > post.end || end - start !== length) return false;
  const body = new DataView(graph.r.bytes.buffer, graph.r.bytes.byteOffset + start, length);
  return (
    body.getUint8(length - 7) === job - 18 &&
    graph.r.bytes.subarray(start + 11, start + 24).every((b) => b === 0) &&
    graph.r.bytes.subarray(start + 27, start + 35).every((b) => b === 0) &&
    body.getUint8(length - 12) === 0 &&
    body.getUint32(length - 6) === 0
  );
}

/** An automatic promotion updates the soldier's player inventory. Verify
 * the owner, location, home and equipment even for wounded figures. Inline
 * timers can shift these fields.
 * @param post - Registered military building owning the list.
 * @param soldier - Resolved figure read in graph order, regardless of record size.
 * @returns Whether the figure belongs to this post and is stationed here.
 */
function stationed(post: MilitaryRecord, soldier: SoldierRecord) {
  return (
    soldier.armorFlag <= 1 &&
    soldier.node === 9 &&
    soldier.state === 3 &&
    soldier.x === post.x &&
    soldier.y === post.y &&
    soldier.owner === post.owner &&
    soldier.home === post.id
  );
}

/** Count residents without making assumptions about first-definition order.
 * @param graph - All figures, including records declared through another object.
 * @param post - Passive list to resolve after the entire graph is available.
 * @returns Rank counts, equipped IDs, identity check and independent roster eligibility.
 */
function roster(graph: Graph, post: MilitaryRecord) {
  const ranks = [0, 0, 0, 0, 0];
  const protectedIds = ranks.map((): number[] => []);
  let verified = true;
  let safe = post.end - post.start === 1 + post.residents.length * passiveBytes(graph.modern);
  for (const id of post.residents) {
    const soldier = graph.soldiers.get(id);
    requireData(soldier !== undefined && soldier.job >= 21 && soldier.job <= 25);
    ranks[soldier.job - 21]!++;
    if (soldier.armorFlag === 1) protectedIds[soldier.job - 21]!.push(id);
    if (!stationed(post, soldier)) verified = false;
    if (!independent(graph, post, soldier)) safe = false;
  }
  return { ranks: Object.freeze(ranks), protectedIds, verified, safe };
}

/** The stable engine only reserves a defender's place while waiting or
 * fighting at the flag. Newer engines reserve it for the complete assignment.
 * @param graph - Resolved soldier states for this snapshot.
 * @param id - Optional defender reference, zero for none.
 * @returns Zero or one occupied place.
 */
function atFlag(graph: Graph, id: number) {
  if (!id) return 0;
  const { task } = graph.soldiers.get(id)!;
  return Number(graph.modern || task === 4 || task === 17);
}

/** Require a commissioned building with a consistent size and no capture in progress.
 * @param data - Original snapshot including the fixed military header.
 * @param record - Validated definition with orders and capturers.
 * @param maxRank - Highest configured military rank.
 * @returns Whether coin management is safe for this building.
 */
function commissioned(data: Uint8Array, record: MilitaryRecord, maxRank: number) {
  const { header } = record;
  const { size, coinCapacity } = postTypes.get(record.kind)!;
  return (
    data[header] === 0 &&
    data[header + 4] === size &&
    data[header + 2]! <= 1 &&
    data.subarray(header + 5, header + 10).every((n) => n === 0) &&
    record.distant === 0 &&
    data[header + 1]! + record.incomingCoins <= coinCapacity &&
    maxRank >= 0
  );
}

/** A disabled add-on can still have a delivery flag in the modern layout.
 * Stock or equipped soldiers in such a game are inconsistent with the lobby.
 * @param record - Original post with armor deliveries and inventory.
 * @param enabled - Whether the snapshot and lobby support armor.
 * @param equipped - Counts of equipped residents grouped by rank.
 * @returns Whether armor state is consistent enough for military edits.
 */
function validEquipment(record: MilitaryRecord, enabled: boolean, equipped: readonly number[]) {
  const stock = (record.equipment[5] ?? 0) + record.incomingArmor;
  if (!enabled) return stock === 0 && !equipped.some(Boolean);
  return record.equipment[6]! <= 1 && stock <= postTypes.get(record.kind)!.armorCapacity;
}

/** Decode the four fixed capacities, player settings and all occupied places.
 * The wire size is a second, independent discriminator for the post type.
 * @param graph - Complete map, assignment graph and soldier index.
 * @param record - Private wire offsets for one registered military building.
 * @param options - Lobby rank ceiling and Leather Economy setting.
 * @returns Public inventory and the private record used for export.
 */
export function militarySite(
  graph: Graph,
  record: MilitaryRecord,
  options: Container['options'],
): MilitarySite {
  const { maxRank } = options;
  const leather = graph.modern && options.leather;
  const { header, id, x, y, owner, incoming, incomingCoins, deployed, distant, equipment } = record;
  const data = graph.r.bytes;
  const { type, capacity, coinCapacity, armorCapacity } = postTypes.get(record.kind)!;
  const coins = data[header + 1]!;
  const present = record.residents.length;
  const defenders = atFlag(graph, record.defender);
  const reserved = incoming + deployed + distant + defenders;
  const { ranks, verified, safe, protectedIds } = roster(graph, record);
  const armoredRanks = Object.freeze(protectedIds.map((ids) => ids.length));
  const rankLimits = Object.freeze(
    ranks.map((_, rank) => (rank > maxRank ? 0 : (equipment[rank] ?? capacity))),
  );
  const active =
    verified &&
    commissioned(data, record, maxRank) &&
    validEquipment(record, leather, armoredRanks);
  const editableRanks =
    active &&
    safe &&
    !record.busy &&
    !record.defender &&
    !reserved &&
    present > 0 &&
    present <= capacity &&
    ranks.every((n, i) => n <= rankLimits[i]!);
  const building = Object.freeze({
    x,
    y,
    owner,
    id,
    type,
    capacity,
    coinCapacity,
    coins,
    acceptsCoins: data[header + 2] === 0,
    present,
    ranks,
    reserved,
    incomingCoins,
    incoming,
    deployed,
    defenders,
    ...(leather && {
      armor: equipment[5]!,
      armorCapacity,
      minimumArmor: 0,
      incomingArmor: record.incomingArmor,
      acceptsArmor: equipment[6] === 1,
      editableArmor: active,
      editableArmorDelivery: active && !record.incomingArmor,
      armoredRanks,
    }),
    rankLimits,
    minimumCoins: 0,
    editableRanks,
    editableCount: editableRanks,
    editableCoins: active,
    editableDelivery: active && !incomingCoins,
  });
  return { record, building, protectedIds };
}
