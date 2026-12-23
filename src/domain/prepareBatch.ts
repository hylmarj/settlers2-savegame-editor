import type { StockKey } from '../model/StockKey';
import { groupLimit, limitFor } from '../model/limits';
import type { BulkError } from './BulkError';
import type { BulkMode } from './BulkMode';
import type { InventoryDraft } from './InventoryDraft';
import { parseQuantity } from './parseQuantity';
import type { PreparedBatch } from './PreparedBatch';

/**
 * Compute the result of an addition against one field of a draft.
 *
 * @param current - Quantity before the operation, or null for invalid text.
 * @param item - Entry to increment.
 * @param amount - Validated nonnegative operand.
 * @returns The sum or the reason this batch cannot be applied.
 */
function increment(
  current: number | null,
  item: StockKey,
  amount: number,
): number | 'invalid' | 'overflow' {
  if (current === null) return 'invalid';
  if (amount === 0) return current;
  const total = current + amount;
  return total <= limitFor(item) ? total : 'overflow';
}

/**
 * Check every requested field and compute totals from the exact patch that
 * would be applied. Previewing a batch never allocates a new draft.
 * Repeated keys are counted once. A replacement can repair an invalid field,
 * whereas an addition requires a usable starting quantity.
 *
 * @param draft - Building selected for the operation.
 * @param items - A nonempty selection, possibly mixing soldiers and goods.
 * @param mode - Apply a fixed quantity or increment each selected entry.
 * @param amount - Unparsed operand, constrained by every selected entry.
 * @returns The proposed changes and totals, or a translatable rejection with any field details.
 */
export function prepareBatch(
  draft: InventoryDraft,
  items: readonly StockKey[],
  mode: BulkMode,
  amount: string,
): PreparedBatch | BulkError {
  const selected = new Set(items);
  if (selected.size === 0) return 'invalid';
  const operand = parseQuantity(amount, groupLimit(selected));
  if (operand === null) return 'amount';
  if (items.some((item) => draft.stock[item] === undefined)) return 'invalid';

  // A single replacement must satisfy every selected reservation at once.
  const floor = draft.batchMinimum(selected, mode);
  if (floor && operand < floor.minimum) return { kind: 'minimum', ...floor };

  // Adding zero still checks every field. Keep spellings such as 0022 so a
  // numerically unchanged addition cannot consume an undo step.
  const preserveText = mode === 'add' && operand === 0;
  const patch = new Map<StockKey, string>();
  let before: number | null = 0;
  let after = 0;
  for (const item of selected) {
    const current = draft.value(item);
    const result = mode === 'set' ? operand : increment(current, item, operand);
    if (typeof result === 'string') return result;
    before = before === null || current === null ? null : before + current;
    after += result;
    patch.set(item, preserveText ? draft.text(item) : String(result));
  }
  return { preview: { before, after, count: selected.size, amount: operand }, patch };
}
