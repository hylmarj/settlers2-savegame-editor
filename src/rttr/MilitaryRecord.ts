import type { OwnedPoint } from '../model/OwnedPoint';
import type { MilitaryBuilding } from '../model/MilitaryBuilding';

/** Positions within a single snapshot. Never expose these to a UI command. */
export interface MilitaryRecord extends OwnedPoint {
  /** Stable game object number. */
  readonly id: number;
  /** Raw building type, distinct from the pointer class. */
  readonly kind: number;
  /** Address of new_built. The coin count and disable flag follow it. */
  readonly header: number;
  /** Address of the promotion timer, which follows a variable-length search timer. */
  readonly promotion: number;
  /** Actual bytes consumed by the optional timer and its owner link. */
  readonly promotionBytes: number;
  /** First byte of the passive troop vector, including its variable count. */
  readonly start: number;
  /** First byte after the passive troop vector. */
  readonly end: number;
  /** Passive object references in the order written by the game. */
  readonly residents: readonly number[];
  /** Active soldiers on missions, including aggressive defenders. */
  readonly deployed: number;
  /** Soldiers ordered but yet to arrive. */
  readonly incoming: number;
  /** Coins already on their way. */
  readonly incomingCoins: number;
  /** The defender at the flag, or zero. */
  readonly defender: number;
  /** Remote capturers still associated with this post. */
  readonly distant: number;
  /** Combat, a capture or soldiers in the departure queue. */
  readonly busy: boolean;
  /** Per-rank limits and stored armor in newer saves. */
  readonly equipment: Uint8Array;
}

/** Record paired with its validated public view after traversing the entire graph. */
export type MilitarySite = { record: MilitaryRecord; building: MilitaryBuilding };

/** A previously resolved defender or passive soldier in the object graph. */
export type SoldierRecord = OwnedPoint & {
  node: number;
  state: number;
  home: number;
  start: number;
  end: number;
  job: number;
  task: number;
  shared: boolean;
};
