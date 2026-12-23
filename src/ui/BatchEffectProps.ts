import type { BatchPreview } from '../domain/BatchPreview';
import type { BulkMode } from '../domain/BulkMode';

/**
 * Both views display the totals computed by the same domain operation.
 * A proposal needs the mode and unit for its instructions. A completed
 * addition names the building that actually received the goods, soldiers or workers.
 */
export type BatchEffectProps = {
  /** Totals captured before committing the change. */
  readonly result: BatchPreview;
} & (
  | {
      /** Selected operation for the next submission. */
      readonly mode: BulkMode;
      /** Unit used by the preview when describing a per-entry change. */
      readonly unit: 'army' | 'workers' | 'goods';
    }
  | {
      /** Localized owner and destination of the completed addition. */
      readonly building: string;
    }
);
