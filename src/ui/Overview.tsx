import { inventoryLabels } from './inventoryLabels';
import type { DirectoryRowProps } from './DirectoryRowProps';
import { memo } from 'preact/compat';
import { count } from '../i18n/numbers';
import { summarizeStock } from '../domain/summarizeStock';
import { icon } from '../icons/icon';
import type { Building } from '../model/Building';
import { ranks } from '../model/items';
import { useCallback, useContext, useLayoutEffect, useRef } from 'preact/hooks';
import { Locale } from '../i18n/locale';
import { RoadMap } from '../map/RoadMap';
import { playerColor } from '../map/playerColor';
import { observeViewport } from '../map/observeViewport';
import type { EditorProps } from './EditorProps';
import { Glyph } from './Glyph';

/**
 * Show materials and soldiers for quick comparisons across inventories.
 * Keep values in item order, including invalid drafts, without counting
 * soldiers currently stationed in forts.
 * @param props - Save edition and stable inventory totals for one building.
 * @returns Four illustrated counts with localized accessible captions.
 */
function Snapshot({ summary, edition }: Pick<DirectoryRowProps, 'summary' | 'edition'>) {
  const t = useContext(Locale);
  const items = inventoryLabels(t, edition);
  return (
    <span class="snapshot">
      {(['logs', 'boards', 'stones', 'army'] as const).map((key) => {
        const value = summary[key];
        const name = key === 'army' ? t.soldiers : items[key];
        return (
          <span key={key} title={name}>
            <img alt={name} src={icon(key === 'army' ? 'privates' : key)} />
            {value === null ? t.fix : count(t, value)}
          </span>
        );
      })}
    </span>
  );
}

/**
 * Reuse the row while another inventory changes. Passing a cached immutable
 * summary instead of the mutable document makes shallow comparison sufficient.
 * @param props - Building address, localized labels, totals and selection state.
 * @returns A keyboard accessible directory button.
 */
function Row({
  edition,
  building,
  number,
  title,
  owner,
  selected,
  summary,
  select,
}: DirectoryRowProps) {
  const t = useContext(Locale);
  return (
    <button
      data-testid={'row-' + building.id}
      aria-pressed={selected}
      onFocus={(event) => {
        // Firefox can leave part of the row outside the page or the list.
        // A pointer press must not move its target before the click arrives.
        const row = event.currentTarget;
        if (row.matches(':focus-visible')) {
          row.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
      }}
      onClick={() => select(building.id)}
    >
      <b class="pin" style={{ backgroundColor: playerColor(building.owner) }}>
        {number}
      </b>
      <span>
        <strong>{title}</strong>
        <small>{owner}</small>
      </span>
      <small title={t.xy}>
        ({building.x}, {building.y})
      </small>
      <Snapshot edition={edition} summary={summary} />
    </button>
  );
}
const DirectoryRow = memo(Row);

/**
 * Mirror the map as a keyboard accessible list. Both paths use storage ids,
 * never the position of a record in a visually sorted list.
 * @param props - Open document and its verified storage index.
 * @returns Labeled map, keyboard shortcut to the inventory, directory and optional record warning.
 */
export function Overview({ doc }: EditorProps) {
  const t = useContext(Locale);
  const { index, selected } = doc;
  const { world } = index;
  const directory = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const list = directory.current!;
    const row = list.querySelector<HTMLButtonElement>('[aria-pressed="true"]')!;

    /**
     * Allow a pixel for whole-number row offsets and fractional scroll positions.
     * @returns True if the selected row fits inside the directory.
     */
    function rowVisible(): boolean {
      const top = row.offsetTop - list.scrollTop;
      return top >= -1 && top + row.offsetHeight <= list.clientHeight + 1;
    }

    /**
     * Reveal the selected row when a new layout changes its height or position.
     * @returns Nothing. Only the local scroll offsets may change.
     */
    function alignRow(): void {
      // Scroll only the directory. A player change made at the bottom of the
      // page must not displace the active inventory or steal keyboard focus.
      const lowerBound = row.offsetTop + row.offsetHeight - list.clientHeight;
      list.scrollTop = Math.min(row.offsetTop, Math.max(list.scrollTop, lowerBound));
    }
    alignRow();
    return observeViewport(list, rowVisible, alignRow);
  }, [selected.id, t]);
  // The directory and map share one stable selection command. Typing in
  // a field changes a single summary without invalidating the road network.
  const select = useCallback((id: number) => doc.choose(id), [doc]);
  const describe = useCallback((b: Building) => index.description(b.id, t), [index, t]);
  return (
    <section class="panel overview" id="overview">
      <div class="bar">
        <h2>
          <Glyph name="map" />
          {t.overview}
        </h2>
        <small>
          {t.players} <b>{index.owners.length}</b> · {t.buildings} <b>{world.buildings.length}</b>
        </small>
      </div>
      <div class="atlas">
        <RoadMap
          world={world}
          selected={selected.id}
          label={t.map}
          onSelect={select}
          describe={describe}
          zoomIn={t.zoomIn}
          zoomOut={t.zoomOut}
          zoomReset={t.zoomReset}
        >
          {/* A focus command stays in the button tab order even on WebKit
              ports where plain Tab skips links. No URL change is involved. */}
          <button
            type="button"
            class="skip-stock"
            onClick={() => document.getElementById(ranks[0])!.focus()}
          >
            {t.skipToStock}
          </button>
        </RoadMap>
        <div class="directory" ref={directory}>
          {world.buildings.map((b) => (
            <DirectoryRow
              key={b.id}
              edition={doc.edition}
              building={b}
              number={index.number(b.id)}
              title={index.title(b.id, t)}
              owner={index.ownerLabel(b.owner, t)}
              selected={selected.id === b.id}
              summary={summarizeStock(doc.session, b)}
              select={select}
            />
          ))}
        </div>
      </div>
      <small class="caption">{t.chooseMarker}</small>
      {world.skipped > 0 && (
        <p class="notice">
          {t.skipped} ({world.skipped})
        </p>
      )}
    </section>
  );
}

/**
 * Keep the active player and inventory visible when scrolling through goods.
 * @param props - Document with a remembered building per player and the shared change count.
 * @returns Linked native selectors and local navigation.
 */
export function Location({ doc, fieldCount }: EditorProps & { fieldCount: number }) {
  const t = useContext(Locale);
  const { index, selected } = doc;
  return (
    <nav class="location" data-edition={doc.edition} aria-label={t.current}>
      <label>
        {t.player}
        <select
          data-testid="player"
          value={selected.owner}
          onChange={(e) => {
            doc.selectOwner(Number(e.currentTarget.value));
          }}
        >
          {index.owners.map((owner) => (
            <option key={owner} value={owner}>
              {index.ownerLabel(owner, t)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t.building}
        <select
          data-testid="building"
          value={selected.id}
          onChange={(e) => {
            doc.choose(Number(e.currentTarget.value));
          }}
        >
          {index.forOwner(selected.owner).map((b) => (
            <option key={b.id} value={b.id}>
              {index.number(b.id)} · {index.title(b.id, t)} ({b.x}, {b.y})
            </option>
          ))}
        </select>
      </label>
      <div class="shortcuts">
        {[
          ['overview', t.overviewShort],
          ['army', t.soldiers],
          ['goods', t.goods],
          ...(doc.edition === 'rttr' ? [['workers', inventoryLabels(t, doc.edition).workers]] : []),
          ['review', t.changes + ' (' + count(t, fieldCount) + ')'],
        ].map(([id, label]) => (
          <a key={id} href={'#' + id}>
            {label}
          </a>
        ))}
      </div>
    </nav>
  );
}
