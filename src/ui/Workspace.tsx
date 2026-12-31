import { StockFinder } from './StockFinder';
import { PostOverview } from './PostOverview';
import { PostDetails } from './PostDetails';
import { Glyph } from './Glyph';
import type { ComponentChildren } from 'preact';
import { useUnloadGuard } from './useUnloadGuard';
import { useContext, useMemo } from 'preact/hooks';
import { Locale } from '../i18n/locale';
import { slotNumber } from '../files/selection';
import type { EditorDocument } from '../app/EditorDocument';
import { useSubscription } from './useSubscription';
import { Overview, Location } from './Overview';
import { BulkEditor } from './BulkEditor';
import { Inventory } from './Inventory';
import { Review } from './Review';
import { postGroups } from './PostEdits';

/**
 * Refresh just the active workspace on a keystroke. The world and map geometry
 * stay stable while the review panel derives its rows from the session.
 * @param props - Open document and controls for selecting its replacement.
 * @returns The file banner, building selector, inventory and export panel.
 */
export function Workspace({ doc, controls }: { doc: EditorDocument; controls: ComponentChildren }) {
  const t = useContext(Locale);
  useSubscription(doc);
  const slot = slotNumber(doc.exportName);
  useUnloadGuard(doc.unsaved);
  // Both maps share a review. Reuse its military field list as the user
  // types in storage, and count a promotion as a change to both ranks.
  const posts = useMemo(() => postGroups(doc), [doc, doc.session.military.changes]);
  const fieldCount = posts.reduce(
    (total, row) => total + row.fields.length,
    doc.session.entries.length,
  );
  return (
    <div class="workspace" data-testid="editor">
      <div class="bar filebar">
        <div>
          <span class="eyebrow">
            {doc.isDemo ? t.title : t.source}
            {slot && ' · ' + t.slot + ' ' + slot}
            {' · '}
            <span data-testid="edition">
              {doc.edition === 'rttr' ? 'Return to the Roots' : 'Gold Edition'}
            </span>
          </span>
          <h1 data-testid="filename">{doc.sourceName || t.demo}</h1>
        </div>
        {controls}
      </div>
      <div class="switch-map" role="group" aria-label={t.buildings}>
        <button
          data-testid="mode-storage"
          aria-pressed={!doc.militaryMode && !doc.finding}
          onClick={() => doc.showMilitary(false)}
        >
          <Glyph name="store" />
          {t.posts.stores}
          <b>{doc.index.world.buildings.length}</b>
        </button>
        <button
          data-testid="mode-military"
          aria-pressed={doc.militaryMode}
          onClick={() => doc.showMilitary(true)}
        >
          <Glyph name="fort" />
          {t.posts.military}
          {doc.index.world.militaryStatus !== 'unverified' && (
            <b>{doc.session.military.posts.length}</b>
          )}
        </button>
        <button data-testid="mode-find" aria-pressed={doc.finding} onClick={() => doc.findStock()}>
          <Glyph name="search" />
          {t.finder.title}
        </button>
      </div>
      {doc.militaryMode ? (
        <PostOverview doc={doc} />
      ) : (
        !doc.finding && (
          <>
            <Overview doc={doc} />
            <Location doc={doc} fieldCount={fieldCount} />
          </>
        )
      )}
      <div class="columns">
        {doc.finding ? (
          <StockFinder doc={doc} />
        ) : doc.militaryMode ? (
          doc.post && <PostDetails key={'post-' + doc.post.id} doc={doc} post={doc.post} />
        ) : (
          <div class="inventory">
            <BulkEditor key={'batch-' + doc.selected.id} doc={doc} />
            {/* A field must never inherit the browser undo buffer of another inventory. */}
            <Inventory key={'inventory-' + doc.selected.id} doc={doc} />
          </div>
        )}
        {/* Fragment navigation needs a fixed target in the document flow.
            A sticky panel may already have slid behind the building toolbar. */}
        <div id="review">
          <Review doc={doc} fieldCount={fieldCount} posts={posts} />
        </div>
      </div>
    </div>
  );
}
