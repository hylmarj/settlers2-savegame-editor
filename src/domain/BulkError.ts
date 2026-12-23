import type { StockKey } from '../model/StockKey';
import type { BatchPreview } from './BatchPreview';
import type { PreparedBatch } from './PreparedBatch';

/**
 * A rejected batch. The view translates these reasons without parsing exception text.
 * - amount: the operand is malformed or too large for at least one requested item.
 * - invalid: the selection is empty, the key is absent or addition needs a numeric value.
 * - overflow: addition would exceed a field's editing limit.
 * - minimum: a replacement would consume reserved stock or protected soldiers.
 *   Keep the strictest floor and its key untranslated so the message can follow language changes.
 */
export type BulkError =
  | 'amount'
  | 'invalid'
  | 'overflow'
  | { readonly kind: 'minimum'; readonly item: StockKey; readonly minimum: number };

/**
 * Narrow the shared failure type before reading a proposal or committing a patch.
 * @param result - The outcome of preparing or previewing a batch.
 * @returns True for a rejection, including those with field-specific details.
 */
export function isBulkError(result: BulkError | PreparedBatch | BatchPreview): result is BulkError {
  return typeof result === 'string' || 'kind' in result;
}
