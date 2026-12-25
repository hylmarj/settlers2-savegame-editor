/**
 * Absolute target values for one military building. Omitted fields keep their
 * imported values. Rank counts always travel together as one ordered vector.
 */
export interface MilitaryChange {
  /** Military record address, independent of inventory ids. */
  readonly id: number;
  /** New on-site amount, excluding ordered deliveries. */
  readonly coins?: number;
  /** New state of the delivery switch. */
  readonly acceptsCoins?: boolean;
  /** New stock of spare armor. Equipped suits never count towards this field. */
  readonly armor?: number;
  /** Whether to request more armor when space becomes available. */
  readonly acceptsArmor?: boolean;
  /** Absolute totals by rank for soldiers inside the building. */
  readonly ranks?: readonly number[];
}
