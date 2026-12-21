/** Current construction supplies and garrison in one storage building. */
export interface StockSummary {
  /** Current logs, or null while the log count is invalid. */
  readonly logs: number | null;
  /** Current boards, or null while the board count is invalid. */
  readonly boards: number | null;
  /** Current stones, or null while the stone count is invalid. */
  readonly stones: number | null;
  /** Soldiers across all ranks, or null if any rank needs attention. */
  readonly army: number | null;
  /** Soldiers in this building when the save was opened. */
  readonly initialArmy: number;
  /** Whether to warn about increasing an unusually large garrison. */
  readonly large: boolean;
}
