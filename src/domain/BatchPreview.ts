/** Effect of a valid bulk operation on the selected fields of one building. */
export interface BatchPreview {
  /** Current total, or null when a replacement repairs an invalid field. */
  readonly before: number | null;
  /** Total across the same fields after the operation. */
  readonly after: number;
  /** Number of distinct selected fields, including unchanged ones. */
  readonly count: number;
  /** Validated quantity to set or add to each selected field. */
  readonly amount: number;
}
