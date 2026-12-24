import type { MilitaryRecord, SoldierRecord } from './MilitaryRecord';
import { type Cursor, requireData } from './Cursor';
import { readBuilding } from './buildings';
import { readNode } from './nodes';
import type { GraphPort } from './GraphPort';
import type { StorageRecord } from './StorageRecord';
import type { StockKey } from '../model/StockKey';
import type { Flag } from '../model/Flag';

/** Decode first definitions inline. Back edges carry just a four-byte reference.
 * Objects and timers have independent identity spaces, including within cycles.
 */
export class Graph implements GraphPort {
  readonly records = new Map<number, StorageRecord>();
  readonly posts = new Map<number, MilitaryRecord>();
  readonly soldiers = new Map<number, SoldierRecord>();
  readonly flags: Flag[] = [];
  private readonly objects = new Map<number, number>();
  readonly timerReferences = new Map<number, number>();
  highestTimer = 0;
  private depth = 0;
  /** Bind the reference tables to a single map.
   * @param r - Reader positioned at the start of the map grid.
   * @param modern - Whether leather and wine fields exist on disk.
   * @param keys - Wire keys for inventories.
   * @param lastId - Object counter at the time of saving.
   */
  constructor(
    readonly r: Cursor,
    readonly modern: boolean,
    private readonly keys: readonly (StockKey | null)[],
    private readonly lastId: number,
  ) {}
  /** Read a reference and, exactly once per nonzero ID, its definition.
   * @param expected - Type omitted from the stream by a typed pointer.
   * @returns Game object ID, or zero when absent.
   */
  object(expected?: number): number {
    const start = this.r.position;
    const id = this.r.int();
    if (!id) return 0;
    const known = this.objects.get(id);
    if (known !== undefined) return this.reference(id, known, expected);
    const kind = expected ?? this.r.word();
    requireData(id <= this.lastId && kind >= 2 && kind <= (this.modern ? 73 : 65));
    requireData(++this.depth <= 512);
    this.objects.set(id, kind);
    if (kind <= 8 || kind === 46 || kind === 70) this.roadNode(kind, id);
    else {
      const info = readNode(this, kind);
      if (info) this.soldiers.set(id, { ...info, start, end: this.r.position + 2, shared: false });
    }
    this.depth--;
    requireData(this.r.word() === ((65535 ^ kind ^ id) & 65535));
    return id;
  }
  /** Check a backlink without consuming a second definition. Production
   * registers also accept shipyards and temples through their base type.
   * Any later link protects a resident from removal or reassignment.
   * @param id - Instance number already seen in the graph.
   * @param known - Concrete type at the first definition.
   * @param expected - Type required by the referring field, if any.
   * @returns The same object ID after checking the type.
   */
  private reference(id: number, known: number, expected?: number) {
    requireData(
      expected === undefined ||
        known === expected ||
        (expected === 5 && (known === 6 || known === 70)),
    );
    const soldier = this.soldiers.get(id);
    if (soldier) soldier.shared = true;
    return id;
  }
  /** Traverse one flag or building, including access roads that introduce other objects.
   * @param kind - Wire type of the current node.
   * @param id - ID registered before following the first outgoing edge.
   * @returns Nothing. Finished posts and storage buildings enter separate indexes.
   */
  private roadNode(kind: number, id: number) {
    const { r } = this;
    r.skip(1);
    const point = { x: r.word(), y: r.word(), owner: r.byte() };
    for (let i = 0; i < 6; i++) this.object(56);
    if (kind === 46) {
      r.skip(1);
      this.list(57);
      r.skip(32);
      this.flags.push(Object.freeze(point));
      return;
    }
    const record = readBuilding(this, kind, id, point, this.keys, this.posts);
    if (record) this.records.set(id, record);
  }
  /** Consume one timer and check its ID-dependent trailer.
   * @returns Nothing. A timer may point back to its owner.
   */
  event() {
    const id = this.r.int();
    if (!id) return;
    const references = (this.timerReferences.get(id) ?? 0) + 1;
    this.timerReferences.set(id, references);
    if (references > 1) return;
    this.highestTimer = Math.max(this.highestTimer, id);
    this.object();
    this.r.skip(12);
    requireData(this.r.word() === ((65535 ^ id) & 65535));
  }
  /** Resolve a counted sequence of object references.
   * @param expected - Implicit wire type when known by the caller.
   * @returns IDs in serialization order.
   */
  list(expected?: number) {
    const n = this.r.count();
    const ids: number[] = [];
    for (let i = 0; i < n; i++) ids.push(this.object(expected));
    return ids;
  }
  /** Check totals after all world and player references have been followed.
   * @param objects - Declared object count, including the implicit empty node.
   * @param events - Active timers in the event manager.
   * @returns Nothing. Disagreement invalidates every candidate address.
   */
  verify(objects: number, events: number) {
    requireData(this.objects.size + 1 === objects && this.timerReferences.size === events);
    this.r.finish();
  }
}
