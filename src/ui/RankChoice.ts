/** A single proposed roster operation. The vacant slot has no source rank,
 * and removal has no destination rank. Neither belongs in a saved roster. */
export interface RankChoice {
  /** Position in the displayed roster before confirmation, including protected residents. */
  readonly slot: number;
  /** Original rank index, or -1 for the recruit control. */
  readonly from: number;
  /** Requested rank index, or -1 for removal. */
  readonly to: number;
}
