import type { OwnedPoint } from './OwnedPoint';

/** Finished posts only. The classification is independent of each game's wire codes. */
export type PostType = 'barracks' | 'guardhouse' | 'watchtower' | 'fortress';

/**
 * Read model shared by the two decoders. Null means the save cannot prove a
 * value. A zero is an observed empty slot. Writers must grant each capability
 * independently and validate it again at export, even for programmatic edits.
 */
export interface MilitaryBuilding extends OwnedPoint {
  /** Local to the military index. A DOS storage id can have the same number. */
  readonly id: number;
  /** Category displayed in the map legend and type filter. */
  readonly type: PostType;
  /** Physical soldier limit before subtracting reservations. */
  readonly capacity: number;
  /** Maximum physical coin stock before subtracting delivery reservations. */
  readonly coinCapacity: number | null;
  /** Coins physically inside the building. */
  readonly coins: number | null;
  /** Explicit delivery policy, or null for an unrecognized state. */
  readonly acceptsCoins: boolean | null;
  /**
   * Requests waiting for dispatch when the save was opened. Gold releases
   * these places on disabling deliveries. Keep the original number in the
   * draft so switching back can restore the orders before export.
   */
  readonly waitingCoins?: number;
  /** Soldiers inside the building, excluding those travelling or on duty outside. */
  readonly present: number | null;
  /** Five counts from private to general, independent of display order. */
  readonly ranks: readonly number[] | null;
  /** Places claimed in addition to the soldiers physically present. */
  readonly reserved: number | null;
  /** Ordered coins that already consume capacity. */
  readonly incomingCoins: number | null;
  /** Soldiers ordered from storage, still in transit. */
  readonly incoming?: number;
  /** Soldiers currently away on a mission. */
  readonly deployed?: number;
  /** Active defenders attached to the post. */
  readonly defenders?: number;
  /** Spare suits in a leather-enabled RttR post, excluding equipment already worn. */
  readonly armor?: number;
  /** Physical shelf space, before subtracting deliveries in transit. */
  readonly armorCapacity?: number;
  /** Orders already allocated to this post. */
  readonly incomingArmor?: number;
  /** Lowest legal spare stock, including any binding equipment commitments. */
  readonly minimumArmor?: number;
  /** True while this post can request new armor shipments. */
  readonly acceptsArmor?: boolean;
  /** Permission to change the stock without disrupting the equipment scheduler. */
  readonly editableArmor?: boolean;
  /** Permission to switch deliveries without rerouting outstanding orders. */
  readonly editableArmorDelivery?: boolean;
  /** Residents wearing armor, by rank. These soldiers retain their identity and rank. */
  readonly armoredRanks?: readonly number[];
  /** Hard lower bound, including any coin committed to a scheduled promotion. */
  readonly minimumCoins?: number;
  /** Maximum number of soldiers for each rank, including game settings. */
  readonly rankLimits?: readonly number[];
  /** Allow changes within the effective coin range. */
  readonly editableCoins?: boolean;
  /** Allow changing the policy without disrupting coins already in transit. */
  readonly editableDelivery?: boolean;
  /** Allow replacing the distribution of ranks in one operation. */
  readonly editableRanks?: boolean;
  /** Allow adding and removing eligible passive soldiers. */
  readonly editableCount?: boolean;
}
