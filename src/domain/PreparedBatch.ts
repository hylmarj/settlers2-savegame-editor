import type { StockKey } from '../model/StockKey';
import type { BatchPreview } from './BatchPreview';

/** One validated operation shared by the preview and the write path. */
export interface PreparedBatch {
  /** Values presented to the user before committing the operation. */
  readonly preview: BatchPreview;
  /** Complete replacement text for each selected field. */
  readonly patch: ReadonlyMap<StockKey, string>;
}
