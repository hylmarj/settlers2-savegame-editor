import { useCallback, useContext, useMemo, useRef, useState } from 'preact/hooks';
import { findStockItems } from '../app/stockSearch';
import type { Language } from '../i18n/Language';
import { Locale } from '../i18n/locale';
import { count } from '../i18n/numbers';
import { icon } from '../icons/icon';
import { extras, workers } from '../model/extra';
import { itemIds } from '../model/items';
import type { StockKey } from '../model/StockKey';
import type { Building } from '../model/Building';
import type { EditorProps } from './EditorProps';
import { Glyph } from './Glyph';
import { inventoryLabels } from './inventoryLabels';
import { StockRow } from './StockRow';

const frequent: readonly StockKey[] = [
  'boards',
  'coins',
  'generals',
  'builders',
  'packDonkeys',
  'armor',
];

/**
 * Keep edited zeros visible so a pending change can always be corrected.
 * @param props - Session, buildings, item, zero filter and focus destination for disappearing rows.
 * @returns The filtered rows, a total for those rows and an atomic restore action.
 */
function Results({
  doc,
  buildings,
  item,
  hide,
  focusSearch,
}: EditorProps & {
  buildings: readonly Building[];
  item: StockKey;
  hide: boolean;
  focusSearch: () => void;
}) {
  const t = useContext(Locale);
  const labels = inventoryLabels(t, doc.edition);
  /**
   * Share the zero filter with the Escape handler so focus follows row visibility.
   * @param building - Store whose imported count determines whether a zero is an edit.
   * @returns True if resetting this item to zero would hide the row.
   */
  const hidesZero = (building: Building) => hide && building.stock[item] === 0;
  const rows = buildings
    .filter((building) => building.stock[item] !== undefined)
    .map((building) => ({
      building,
      value: doc.session.value(building.id, item),
      text: doc.session.text(building.id, item),
    }))
    .filter((row) => row.value !== 0 || !hidesZero(row.building));
  const valid = rows.every((row) => row.value !== null);
  const total = valid
    ? count(
        t,
        rows.reduce((sum, row) => sum + row.value!, 0),
      )
    : t.fix;
  const changed = rows.some((row) => row.text !== String(row.building.stock[item]));
  return (
    <>
      <div class="find-strip" role="status">
        <img src={icon(item)} alt="" />
        <strong>{labels[item]}</strong>
        <span>
          {t.finder.visible} <b data-testid="finder-total">{total}</b>
        </span>
      </div>
      <div class="find-rows">
        {rows.map((row) => (
          <StockRow
            key={item + '-' + row.building.id}
            {...row}
            doc={doc}
            item={item}
            onRestoreHidden={hidesZero(row.building) ? focusSearch : undefined}
          />
        ))}
        {!rows.length && <p class="find-empty">{t.posts.noMatch}</p>}
      </div>
      <div class="bar find-footer">
        <small>
          {t.buildings} <b>{rows.length}</b>
        </small>
        <button
          data-testid="finder-restore"
          disabled={!changed}
          onClick={() =>
            doc.restoreRows(
              rows.map((row) => row.building.id),
              item,
            )
          }
        >
          {t.finder.restore}
        </button>
      </div>
    </>
  );
}

/**
 * Search the active player's complete stock catalog, independently of the
 * selected building type. Rows keep their original ids when filters change.
 * A new query ranks matches again. An explicit choice survives translation.
 * @param props - Document supplying the owner, supported items and shared history.
 * @returns The stock comparison panel with live, editable quantities.
 */
export function StockFinder({ doc }: EditorProps) {
  const t = useContext(Locale);
  const labels = inventoryLabels(t, doc.edition);
  const [query, setQuery] = useState('');
  // Keep the ranking of an active query stable when the display language changes.
  const [language, setLanguage] = useState(t.locale as Language);
  const [choice, choose] = useState<StockKey | undefined>('boards');
  const [scope, setScope] = useState('all');
  const [hide, setHide] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const focusSearch = useCallback(() => {
    // Preserve the query until the user types a replacement.
    search.current!.focus();
    search.current!.select();
  }, []);
  const stores = doc.index.forOwner(doc.selected.owner);
  const keys = useMemo(
    () =>
      [...itemIds, ...extras, ...workers].filter((item) =>
        stores.some((b) => b.stock[item] !== undefined),
      ),
    [stores],
  );
  const matches = useMemo(
    () => findStockItems(language, doc.edition, keys, query),
    [keys, language, doc.edition, query],
  );
  const item = choice && matches.includes(choice) ? choice : matches[0];
  const suggestions = query.trim()
    ? matches.slice(0, 6)
    : frequent.filter((key) => keys.includes(key));
  const buildings = stores.filter((b) => scope === 'all' || scope === b.type);
  return (
    <section class="panel finder" ref={panel} data-testid="finder">
      <h2>
        <Glyph name="search" />
        {t.finder.title}
      </h2>
      <p>{t.finder.intro}</p>
      <div class="find-controls">
        <label>
          {t.player}
          <select
            data-testid="finder-player"
            value={doc.selected.owner}
            onChange={(event) => {
              setScope('all');
              doc.selectOwner(Number(event.currentTarget.value));
            }}
          >
            {doc.index.owners.map((owner) => (
              <option key={owner} value={owner}>
                {doc.index.ownerLabel(owner, t)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t.buildings}
          <select
            data-testid="finder-scope"
            value={scope}
            onChange={(event) => setScope(event.currentTarget.value)}
          >
            <option value="all">{t.finder.all}</option>
            {[...new Set(stores.map((b) => b.type))].map((type) => (
              <option key={type} value={type}>
                {t[type]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t.finder.search}
          <input
            ref={search}
            data-testid="finder-search"
            type="search"
            autoComplete="off"
            spellcheck={false}
            value={query}
            placeholder={t.finder.placeholder}
            onInput={(event) => {
              const next = event.currentTarget.value;
              setLanguage(t.locale as Language);
              setQuery(next);
              choose(next.trim() ? undefined : item);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.isComposing) {
                event.preventDefault();
                panel.current!.querySelector<HTMLInputElement>('.find-amount input')?.focus();
              }
            }}
          />
        </label>
        <label>
          {t.finder.item}
          <select
            data-testid="finder-item"
            value={item ?? ''}
            disabled={!item}
            onChange={(event) => choose(event.currentTarget.value as StockKey)}
          >
            {matches.map((key) => (
              <option key={key} value={key}>
                {labels[key]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {item ? (
        <>
          <div class="find-chips">
            {suggestions.map((key) => (
              <button
                key={key}
                data-testid={'finder-chip-' + key}
                aria-pressed={key === item}
                onClick={() => choose(key)}
              >
                <img alt="" src={icon(key)} />
                {labels[key]}
              </button>
            ))}
          </div>
          <div class="find-filter bar">
            <label>
              <input
                type="checkbox"
                checked={hide}
                data-testid="finder-hide"
                onChange={(event) => setHide(event.currentTarget.checked)}
              />
              {t.finder.hide}
            </label>
            <a href="#review">{t.changes}</a>
          </div>
          <Results
            doc={doc}
            item={item}
            buildings={buildings}
            hide={hide}
            focusSearch={focusSearch}
          />
        </>
      ) : (
        <p role="status" class="find-empty">
          {t.finder.empty}
        </p>
      )}
    </section>
  );
}
