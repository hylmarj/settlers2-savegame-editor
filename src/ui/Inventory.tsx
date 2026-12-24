import { reserveIncrease } from '../domain/reserveIncrease';
import { inventoryLabels, inventoryGroups, minimumReason } from './inventoryLabels';
import { useContext } from 'preact/hooks';
import { Locale } from '../i18n/locale';
import { icon } from '../icons/icon';
import { summarizeStock } from '../domain/summarizeStock';
import { count, numbers } from '../i18n/numbers';
import { limitFor, RANK_LIMIT, GOODS_LIMIT } from '../model/limits';
import { ranks } from '../model/items';
import type { StockKey } from '../model/StockKey';
import { sections } from '../model/sections';
import type { EditorProps } from './EditorProps';

/**
 * Preserve invalid drafts, including the empty string, while leaving the
 * original amount visible. Edits made before blur share one undo step.
 * Focusing a field alone does not change history.
 * Announce any validation advice first, followed by the imported count.
 * @param props - Document and stable item key.
 * @returns One labeled field with translated validation and original value.
 */
function Field({ doc, item }: EditorProps & { item: StockKey }) {
  const t = useContext(Locale);
  const labels = inventoryLabels(t, doc.edition);
  const { selected, session } = doc;
  const original = selected.stock[item]!;
  const floor = selected.minimum?.[item] ?? 0;
  const free = selected.available?.[item];
  const text = session.text(selected.id, item);
  const limit = limitFor(item);
  const value = session.value(selected.id, item);
  const invalid = value === null;
  const reserve = selected.hqReserve?.[item];
  const extra = reserveIncrease(selected, item, value);
  const originalId = 'original-' + item;
  const hintId = 'hint-' + item;
  return (
    <div class={'field' + (invalid ? ' bad' : value !== original ? ' edited' : '')}>
      <img src={icon(item)} alt="" />
      <label for={item}>{labels[item]}</label>
      <small title={t.original}>
        {/* Keep the decorative rank prefix outside the accessible description. */}
        <span id={originalId}>
          <span class="sr">{t.original} </span>
          {count(t, original)}
          {free !== undefined && free !== original && (
            <span class="availability">
              {labels.available} {count(t, free + (value ?? original) - original)}
            </span>
          )}
          {reserve && (
            <span class="availability" data-testid={'reserve-' + item}>
              {t.reserve} {reserve.assigned}
              {extra > 0 && ' → ' + (reserve.assigned + extra)} / {reserve.target}
            </span>
          )}
          {floor > 0 && (
            <span class="availability">
              {labels.minimum} {count(t, floor)}
            </span>
          )}
        </span>
      </small>
      <input
        id={item}
        data-testid={'item-' + item}
        aria-label={labels[item]}
        aria-invalid={invalid}
        aria-describedby={invalid ? hintId + ' ' + originalId : originalId}
        value={text}
        inputMode="numeric"
        autoComplete="off"
        spellcheck={false}
        onFocus={(e) => {
          const field = e.currentTarget;
          field.select();
          // WebKit can leave the keyboard target behind the sticky player bar.
          field.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
        }}
        onInput={(e) => doc.edit(item, e.currentTarget.value)}
        onBlur={() => doc.commit()}
      />
      {invalid && (
        <small class="validation" id={hintId}>
          {floor > limit
            ? numbers(t, t.keepOriginal, { original })
            : numbers(t, t.whole, { minimum: floor, limit })}
          {floor > 0 && ' ' + minimumReason(t, item)}
        </small>
      )}
    </div>
  );
}

/**
 * Use the same keys for visible inventory groups and bulk operations.
 * @param props - Active document with its selected building and draft values.
 * @returns Ranks and goods followed by any enabled add-ons and civilian professions.
 */
export function Inventory(props: EditorProps) {
  const t = useContext(Locale);
  const groups = inventoryGroups(props.doc.selected.stock);
  const labels = inventoryLabels(t, props.doc.edition);
  const rttr = props.doc.edition === 'rttr';
  const armyHint = props.doc.selected.hqReserve ? t.guardHint : t.armyHint;
  const { army, initialArmy, large } = summarizeStock(props.doc.session, props.doc.selected);
  return (
    <>
      <section class="panel stock" id="army">
        <div class="bar">
          <h2>{t.soldiers}</h2>
          <strong data-testid="army-total">
            {t.total} {count(t, initialArmy)}
            {army !== initialArmy && <> → {army === null ? t.fix : count(t, army)}</>}
          </strong>
        </div>
        <p>{numbers(t, rttr ? t.rttrHint : armyHint, { limit: RANK_LIMIT })}</p>
        {large && (
          <p data-testid="large" class="notice">
            {t.large}
          </p>
        )}
        <div class="ranks">
          {ranks.map((item) => (
            <Field key={item} item={item} {...props} />
          ))}
        </div>
      </section>
      <section class="panel stock" id="goods">
        <h2>{t.goods}</h2>
        <p>{numbers(t, rttr ? t.rttrHint : t.stockHint, { limit: GOODS_LIMIT })}</p>
        {(Object.keys(sections) as (keyof typeof sections)[]).map((group) => (
          <section class="category" key={group}>
            <div class="bar">
              <h3>{t.groups[group]}</h3>
              <small>
                {t.original} <span aria-hidden="true">→</span> {t.quantity}
              </small>
            </div>
            <div class="goods">
              {sections[group].map((item) => (
                <Field key={item} item={item} {...props} />
              ))}
            </div>
          </section>
        ))}
      </section>
      {(['extras', 'workers'] as const).map(
        (group) =>
          groups[group].length > 0 && (
            <section key={group} class="panel stock" id={group}>
              <h2>{labels[group]}</h2>
              <div class="goods">
                {groups[group].map((item) => (
                  <Field key={item} item={item} {...props} />
                ))}
              </div>
            </section>
          ),
      )}
    </>
  );
}
