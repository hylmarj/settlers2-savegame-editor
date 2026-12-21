/** Net effect on one player's soldiers, shared by the review heading and details. */
export interface ArmyRow {
  /** Zero-based player ID used by the building index. */
  readonly owner: number;
  /** Signed change across all ranks, or null until every rank is valid. */
  readonly delta: number | null;
  /** Whether this player's increase warrants a nonblocking advisory. */
  readonly warn: boolean;
}
