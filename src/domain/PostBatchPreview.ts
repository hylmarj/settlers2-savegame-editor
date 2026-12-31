import type { PostBatchRow } from './PostBatchRow';
import type { PostOperation } from './PostOperation';

/** Read-only confirmation for one operation over the current military map. */
export interface PostBatchPreview {
  /** A player slot or explicit consent to include all owners matching the filters. */
  readonly owner: number | 'all';
  /** Action requested for each selected post. */
  readonly operation: PostOperation;
  /** Zero-based rank for recruitment, from private to general. */
  readonly rank: number | undefined;
  /** One result per selected post, in map order, with the original marker numbers. */
  readonly rows: readonly PostBatchRow[];
  /** Visible posts belonging to the selected owner or owners. */
  readonly selected: number;
  /** Posts whose validated targets differ from their current values. */
  readonly changed: number;
  /** Posts that cannot safely perform the requested operation. */
  readonly restricted: number;
  /** Eligible posts already at the target, including full garrisons. */
  readonly unchanged: number;
  /** Pieces added or removed, soldiers affected once each, or switches changed. */
  readonly units: number;
  /** Places claimed outside the garrisons, or null if a count was unavailable. */
  readonly reserved: number | null;
}
