import { PostBatch } from './PostBatch';
import { useContext, useLayoutEffect, useMemo, useRef } from 'preact/hooks';
import type { EditorProps } from './EditorProps';
import type { PostType } from '../model/MilitaryBuilding';
import { Locale } from '../i18n/locale';
import { RoadMap } from '../map/RoadMap';
import { playerColor } from '../map/playerColor';
import { PostBadge } from './PostBadge';
import { deliveryLabel, fraction } from './postLabels';
import { inventoryLabels } from './inventoryLabels';
import { icon } from '../icons/icon';

const types: readonly PostType[] = ['barracks', 'guardhouse', 'watchtower', 'fortress'];

/** Combine player and type with any number of independent conditions.
 * @param props - Open document owning the current query.
 * @returns Labelled native selects and toggle buttons.
 */
function Filters({ doc }: EditorProps) {
  const t = useContext(Locale);
  const p = t.posts;
  const query = doc.postFilters;
  const owners = [...new Set(doc.session.military.posts.map((b) => b.owner))].sort((a, b) => a - b);
  return (
    <div class="post-filters">
      <label>
        {t.player}
        <select
          data-testid="post-owner"
          value={query.owner ?? ''}
          onChange={(e) =>
            doc.filterPosts({
              ...query,
              owner: e.currentTarget.value === '' ? undefined : Number(e.currentTarget.value),
            })
          }
        >
          <option value="">{p.allPlayers}</option>
          {owners.map((owner) => (
            <option key={owner} value={owner}>
              {doc.index.ownerLabel(owner, t)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t.building}
        <select
          data-testid="post-type"
          value={query.type ?? ''}
          onChange={(e) =>
            doc.filterPosts({
              ...query,
              type: types.find((type) => type === e.currentTarget.value),
            })
          }
        >
          <option value="">{p.allTypes}</option>
          {types.map((type) => (
            <option key={type} value={type}>
              {p[type]}
            </option>
          ))}
        </select>
      </label>
      <div class="post-chips">
        {(['vacant', 'empty', 'blocked', 'edited'] as const).map((key) => (
          <button
            key={key}
            data-testid={'filter-' + key}
            aria-pressed={!!query[key]}
            onClick={() => doc.filterPosts({ ...query, [key]: !query[key] })}
          >
            {p[key]}
          </button>
        ))}
        <button class="clear-filters" data-testid="clear-posts" onClick={() => doc.filterPosts({})}>
          {p.clear}
        </button>
      </div>
    </div>
  );
}

/** Draw exactly the posts that match the search. Keep an edited selection
 * visible in the detail panel even if it just stopped matching the query.
 * @param props - Document with independent warehouse and military selections.
 * @returns A military map and scrollable list or a localized empty state.
 */
export function PostOverview({ doc }: EditorProps) {
  const t = useContext(Locale);
  const p = t.posts;
  const ledger = doc.session.military;
  const status = doc.index.world.militaryStatus;
  const query = doc.postFilters;
  const changes = ledger.changes;
  const rows = useMemo(() => doc.visiblePosts, [doc, query, changes]);
  // Amounts change frequently. Reproject roads and resolve pin collisions
  // only when the ordered set of visible buildings actually changes.
  const addresses = rows.map((row) => row.id).join(',');
  const world = useMemo(
    () => ({ ...doc.index.world, buildings: rows.map((row) => ledger.original(row.id)) }),
    [doc, addresses],
  );
  const list = useRef<HTMLDivElement>(null);
  const selected = doc.post;
  const focus = selected?.id;
  const labels = inventoryLabels(t, doc.edition);
  useLayoutEffect(() => {
    const row = list.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]');
    if (row) {
      const root = list.current!;
      root.scrollTop = Math.min(
        row.offsetTop,
        Math.max(root.scrollTop, row.offsetTop + row.offsetHeight - root.clientHeight),
      );
    }
  }, [focus, world, t]);
  return (
    <section class="panel post-overview" id="overview">
      <div class="bar">
        <h2>{p.military}</h2>
        {status !== 'unverified' && (
          <strong class="post-results" role="status" data-testid="post-results">
            {rows.length} / {ledger.posts.length}
          </strong>
        )}
      </div>
      {status && (
        <p class="notice" role="status" data-testid="post-diagnostic">
          {p[status]}
        </p>
      )}
      {ledger.posts.length > 0 && <Filters doc={doc} />}
      {ledger.posts.length > 0 && <PostBatch key={query.owner ?? 'choose'} doc={doc} />}
      {rows.length === 0 ? (
        status !== 'unverified' && (
          <p class="post-empty" data-testid="post-empty">
            {ledger.posts.length ? p.noMatch : p.none}
          </p>
        )
      ) : (
        <div class="atlas military-atlas">
          <RoadMap
            world={world}
            selected={focus!}
            label={p.military}
            zoomIn={t.zoomIn}
            zoomOut={t.zoomOut}
            zoomReset={t.zoomReset}
            onSelect={(id) => doc.choosePost(id)}
            describe={(b) =>
              p[b.type] + ' · ' + doc.index.ownerLabel(b.owner, t) + ' (' + b.x + ', ' + b.y + ')'
            }
          >
            <button
              class="skip-stock"
              onClick={() => document.getElementById('post-details')!.focus()}
            >
              {p.detail}
            </button>
          </RoadMap>
          <div ref={list} class="post-list">
            {rows.map((b, i) => (
              <button
                key={b.id}
                class="post-row"
                data-testid={'post-' + b.id}
                aria-pressed={focus === b.id}
                onClick={() => doc.choosePost(b.id)}
              >
                <b class="pin" style={{ backgroundColor: playerColor(b.owner) }}>
                  {i + 1}
                </b>
                <PostBadge type={b.type} />
                <span class="post-name">
                  <strong>
                    {p[b.type]}{' '}
                    <small>
                      ({b.x}, {b.y})
                    </small>
                  </strong>
                  <small>{doc.index.ownerLabel(b.owner, t)}</small>
                </span>
                {b !== ledger.original(b.id) && (
                  <span class="edit-dot" title={p.edited} aria-label={p.edited}>
                    ●
                  </span>
                )}
                <span class="post-summary">
                  <span>
                    <img src={icon('privates')} alt={p.present} />
                    {fraction(b.present, b.capacity)}
                  </span>
                  <span>
                    <img src={icon('coins')} alt={labels.coins} />
                    {fraction(b.coins, b.coinCapacity)}
                  </span>
                  <span class="delivery" data-active={String(b.acceptsCoins)} title={p.delivery}>
                    {deliveryLabel(b, t)}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      {selected && !rows.includes(selected) && (
        <p class="notice" role="status">
          {p.outside}
        </p>
      )}
      {doc.edition === 'gold' && !!ledger.posts.length && <p class="caption">{p.gold}</p>}
    </section>
  );
}
