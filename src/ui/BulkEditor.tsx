import { inventoryLabels, inventoryGroups } from './inventoryLabels';
import { useContext, useLayoutEffect, useState } from 'preact/hooks';
import type { BulkMode } from '../domain/BulkMode';
import type { BatchEffectProps } from './BatchEffectProps';
import type { BatchFeedback } from './BatchFeedback';
import { Locale } from '../i18n/locale';
import { count, numbers } from '../i18n/numbers';
import { groupLimit } from '../model/limits';

import type { EditorProps } from './EditorProps';

/**
 * Present the exact values accepted by the batch validator. A set operation
 * can repair incomplete fields, so the starting total may be unknown.
 * @param props - Totals and either the proposed operation or the building that received an addition.
 * @returns A localized explanation of the proposed or applied change.
 */
function Effect(props: BatchEffectProps) {
  const t = useContext(Locale);
  const { amount, count: size, before, after } = props.result;
  const delta = amount * size;
  let message;
  if ('building' in props) {
    const status = delta === 0 ? t.batchUnchanged : numbers(t, t.batchAdded, { delta });
    message = (
      <span data-testid="bulk-result">
        {status} {props.building}
      </span>
    );
  } else {
    const { mode, army } = props;
    const template =
      mode === 'add' ? (army ? t.addArmy : t.addGoods) : army ? t.setArmy : t.setGoods;
    message = <span>{numbers(t, template, { amount, count: size, delta })}</span>;
  }
  return (
    <>
      {message}
      <strong>
        {t.total} {before === null ? t.unknownTotal : count(t, before)} → {count(t, after)}
      </strong>
    </>
  );
}

/**
 * Collect a single atomic operation. Scope names come from the group catalog,
 * never from translated option text. No partial result is displayed on error.
 * @param props - Active document with its current building selection.
 * @returns A form scoped to the currently selected building.
 */
export function BulkEditor({ doc }: EditorProps) {
  const t = useContext(Locale);
  const groups = inventoryGroups(doc.selected.stock);
  const labels = inventoryLabels(t);
  const [scope, setScope] = useState<keyof typeof groups>('all');
  const [mode, setMode] = useState<BulkMode>('set');
  const [amount, setAmount] = useState('');
  const [feedback, setFeedback] = useState<BatchFeedback>();
  const addition = feedback === 'rejected' ? undefined : feedback;
  const building = doc.index.description(doc.selected.id, t);
  const revision = doc.session.entriesFor(doc.selected.id);
  // Forget the message as soon as the draft changes. Undo can restore the
  // same revision later, but it should never revive an old confirmation.
  useLayoutEffect(() => {
    if (addition && addition.revision !== revision) setFeedback(undefined);
  }, [addition, revision]);
  const items = groups[scope];
  // The source inventory can change through typing, restore or undo. Recompute
  // against this revision instead of retaining an error from a previous attempt.
  const preview = doc.session.preview(doc.selected.id, items, mode, amount);
  const error =
    typeof preview === 'string' && (amount !== '' || feedback === 'rejected') ? preview : null;
  /**
   * Bind an accepted addition's original totals to the resulting inventory.
   * Retain rejected amounts for correction and keep replacements repeatable.
   * @returns Nothing. A changed inventory consumes one undo step.
   */
  function apply(): void {
    const failure = doc.apply(items, mode, amount);
    if (failure === null && mode === 'add' && typeof preview !== 'string') {
      setFeedback({ result: preview, revision: doc.session.entriesFor(doc.selected.id) });
      setAmount('');
    } else {
      setFeedback(failure === null ? undefined : 'rejected');
    }
  }
  /**
   * Start a new proposal whenever the player changes a form control.
   * @returns Nothing. Empty operands remain quiet until another submission.
   */
  function clearFeedback(): void {
    setFeedback(undefined);
  }
  return (
    <section class="panel batch">
      <h3>{t.batch}</h3>
      <div class="target" data-testid="bulk-target">
        {building}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          apply();
        }}
        onInput={clearFeedback}
        onChange={clearFeedback}
      >
        <label class="group">
          {t.scope}
          <select
            data-testid="scope"
            value={scope}
            onChange={(e) => setScope(e.currentTarget.value as keyof typeof groups)}
          >
            {(Object.keys(groups) as (keyof typeof groups)[])
              .filter((key) => groups[key].length)
              .map((key) => (
                <option key={key} value={key}>
                  {labels[key]}
                </option>
              ))}
          </select>
        </label>
        <label>
          {t.mode}
          <select
            data-testid="operation"
            value={mode}
            onChange={(e) => setMode(e.currentTarget.value as BulkMode)}
          >
            <option value="set">{t.set}</option>
            <option value="add">{t.add}</option>
          </select>
        </label>
        <label>
          {t.amount}
          <input
            data-testid="amount"
            inputMode="numeric"
            autoComplete="off"
            value={amount}
            aria-describedby="batch-effect"
            aria-invalid={error === 'amount'}
            onFocus={(event) => {
              // Tabbing back from Apply can leave the amount under the sticky player bar.
              event.currentTarget.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
            }}
            onInput={(e) => setAmount(e.currentTarget.value)}
          />
        </label>
        <div id="batch-effect" data-testid="bulk-preview" class="effect" aria-live="polite">
          <strong>
            {labels[scope]} ({items.length})
          </strong>
          {typeof preview !== 'string' ? (
            <Effect mode={mode} army={scope === 'army'} result={preview} />
          ) : error ? (
            <span class="problem" data-testid="bulk-error">
              {numbers(t, t.bulkErrors[error], { limit: groupLimit(items) })}
            </span>
          ) : addition ? (
            <Effect result={addition.result} building={building} />
          ) : (
            <span>{t.batchNote}</span>
          )}
        </div>
        <button type="submit" data-testid="apply">
          {t.apply}
        </button>
      </form>
    </section>
  );
}
