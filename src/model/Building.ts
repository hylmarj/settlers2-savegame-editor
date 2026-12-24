import type { HeadquartersReserve } from './HeadquartersReserve';
import type { Inventory } from './Inventory';
import type { OwnedPoint } from './OwnedPoint';

/** A verified pairing of one building and its original inventory. */
export interface Building extends OwnedPoint {
  /** Storage record index, unique only within this save. */
  readonly id: number;
  /** Building record index, independent of the inventory index. */
  readonly buildingId: number;
  /** Storage building category decoded from the building table. */
  readonly type: 'hq' | 'warehouse' | 'harbor';
  /** Imported quantities before any changes in the edit session. */
  readonly stock: Inventory;
  /** DOS HQ defenders are held separately from available soldiers. */
  readonly hqReserve?: HeadquartersReserve;
  /** Protected quantities already reserved or armored. Gold has no such counters. */
  readonly minimum?: Partial<Inventory>;
  /** Stock free for use when the RttR snapshot was taken. */
  readonly available?: Partial<Inventory>;
}
