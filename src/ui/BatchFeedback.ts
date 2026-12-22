import type { BatchPreview } from '../domain/BatchPreview';
import type { Entry } from '../domain/Entry';

/**
 * Form feedback after submission. A rejection reveals validation for the
 * current input. A successful addition is valid only for the resulting draft.
 * An untouched form has no feedback and uses the live preview.
 */
export type BatchFeedback =
  | 'rejected'
  | {
      /** Accepted totals, calculated before applying the addition. */
      readonly result: BatchPreview;
      /** Unique entries array from the resulting inventory revision. */
      readonly revision: readonly Entry[];
    };
