import { memo } from 'preact/compat';
import { useContext } from 'preact/hooks';
import { reserveIncrease } from '../domain/reserveIncrease';
import { Locale } from '../i18n/locale';
import { count } from '../i18n/numbers';
import { playerColor } from '../map/playerColor';
import { limitFor } from '../model/limits';
import { inventoryLabels } from './inventoryLabels';
import { quantityError, revealStock } from './stockFields';
import type { StockRowProps } from './StockRowProps';

/**
 * Separate available stock from an editing floor. An armored soldier may be
 * both available and protected, so subtracting the minimum would be wrong.
 * @param props - Building and the validated value of its displayed item.
 * @returns Imported count, availability, protected minimum and Gold reserve if present.
 */
function Balances({ doc, building, item, value }: StockRowProps) {
  const t = useContext(Locale);
  const labels = inventoryLabels(t, doc.edition);
  const original = building.stock[item]!;
  const free = building.available?.[item];
  const minimum = building.minimum?.[item] ?? 0;
  const reserve = building.hqReserve?.[item];
  const extra = reserveIncrease(building, item, value);
  return (
    <small class="find-balances" id={'balances-' + building.id}>
      <span>
        {t.original} <b>{count(t, original)}</b>
      </span>
      {free !== undefined && value !== null && (
        <span>
          {labels.available} <b>{count(t, free + value - original)}</b>
        </span>
      )}
      {minimum > 0 && (
        <span>
          {labels.minimum} <b>{count(t, minimum)}</b>
        </span>
      )}
      {reserve && (
        <span>
          {t.reserve}{' '}
          <b>
            {reserve.assigned}
            {extra > 0 && ' → ' + (reserve.assigned + extra)} / {reserve.target}
          </b>
        </span>
      )}
      {value === null && (
        <span class="find-error">{quantityError(t, item, minimum, original)}</span>
      )}
    </small>
  );
}

/**
 * Keep each field tied to one building and one item, even after filtering.
 * The name opens this same field in the standard building view. Escape
 * restores the imported count without affecting other drafts.
 * @param props - Stable target and current raw and parsed values.
 * @returns A labeled quantity input and validated shortcuts.
 */
function Row(props: StockRowProps) {
  const { doc, building, item, value, text } = props;
  const t = useContext(Locale);
  const { id, x, y } = building;
  const original = building.stock[item]!;
  const description = doc.index.description(id, t) + ' · ' + inventoryLabels(t, doc.edition)[item];
  return (
    <div
      data-testid={'finder-row-' + id}
      class={'find-row' + (value === null ? ' bad' : value !== original ? ' edited' : '')}
    >
      <div class="find-store">
        <b class="pin" style={{ backgroundColor: playerColor(building.owner) }}>
          {doc.index.number(id)}
        </b>
        <div>
          <button class="find-link" title={description} onClick={() => revealStock(doc, id, item)}>
            {doc.index.title(id, t)}{' '}
            <span>
              ({x}, {y})
            </span>
          </button>
          <Balances {...props} />
        </div>
      </div>
      <div class="find-amount">
        <input
          data-testid={'finder-quantity-' + id}
          value={text}
          inputMode="numeric"
          autoComplete="off"
          spellcheck={false}
          aria-label={description}
          aria-invalid={value === null}
          aria-describedby={'balances-' + id}
          onFocus={(event) => event.currentTarget.select()}
          onInput={(event) => doc.editRow(id, item, event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              // Update the DOM before selection. A later value change would move the caret to the end.
              const field = event.currentTarget;
              field.value = String(original);
              doc.editRow(id, item, field.value);
              // Transfer focus before Preact removes the row and the browser falls back to body.
              if (props.onRestoreHidden) props.onRestoreHidden();
              else field.select();
            }
          }}
          onBlur={() => doc.commit()}
        />
        {[1, 10, 100].map((step) => (
          <button
            key={step}
            data-testid={'finder-add-' + id + '-' + step}
            disabled={value === null || value + step > limitFor(item)}
            aria-label={t.add + ' +' + step + ' · ' + description}
            onClick={() => doc.increment(id, item, step)}
          >
            +{step}
          </button>
        ))}
      </div>
    </div>
  );
}

export const StockRow = memo(Row);
