import type { ComponentChildren } from 'preact';
import { useUnloadGuard } from './useUnloadGuard';
import { useContext } from 'preact/hooks';
import { Locale } from '../i18n/locale';
import { slotNumber } from '../files/selection';
import type { EditorDocument } from '../app/EditorDocument';
import { useSubscription } from './useSubscription';
import { Overview, Location } from './Overview';
import { BulkEditor } from './BulkEditor';
import { Inventory } from './Inventory';
import { Review } from './Review';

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
      <Overview doc={doc} />
      <Location doc={doc} />
      <div class="columns">
        <div class="inventory">
          <BulkEditor key={'batch-' + doc.selected.id} doc={doc} />
          {/* A field must never inherit the browser undo buffer of another inventory. */}
          <Inventory key={'inventory-' + doc.selected.id} doc={doc} />
        </div>
        {/* Fragment navigation needs a fixed target in the document flow.
            A sticky panel may already have slid behind the building toolbar. */}
        <div id="review">
          <Review doc={doc} />
        </div>
      </div>
    </div>
  );
}
