import { PostEdits, type postGroups } from './PostEdits';
import type { Entry } from '../domain/Entry';
import { useCallback, useContext } from 'preact/hooks';
import { Locale } from '../i18n/locale';
import { count, numbers } from '../i18n/numbers';
import { ARMY_WARNING_THRESHOLD } from '../domain/summarizeStock';
import type { EditorProps } from './EditorProps';
import { Glyph } from './Glyph';
import { Edits } from './Edits';
import { ArmyChanges } from './ArmyChanges';
import { armyRows } from '../app/armyRows';
import { ownerNotice } from './ownerNotice';
import { ExportPanel } from './ExportPanel';

/**
 * Derive visible scope from the same revisions as the downloadable bytes.
 * Checking the backup box never asserts that the user reviewed future edits.
 * @param props - Open document, military change groups and the count shared with navigation.
 * @returns History actions, affected players and buildings, and export controls.
 */
export function Review({
  doc,
  posts,
  fieldCount,
}: EditorProps & { posts: ReturnType<typeof postGroups>; fieldCount: number }) {
  const { session, index } = doc;
  const t = useContext(Locale);
  const changed = index.world.buildings.filter((b) => session.entriesFor(b.id).length > 0);
  const owners = new Set([...changed.map((b) => b.owner), ...posts.map(({ post }) => post.owner)]);
  const canReset = doc.militaryMode
    ? posts.some((row) => row.post.id === doc.post?.id)
    : session.entriesFor(doc.selected.id).length > 0;
  const notice = ownerNotice(doc, owners, t);
  const armies = armyRows(doc, owners);
  const armyWarning = armies.some((row) => row.warn)
    ? numbers(t, t.armyGrowthIndicator, { limit: ARMY_WARNING_THRESHOLD })
    : null;
  const firstInvalid = session.entries.find((e) => e.value === null);
  // Switch inventories first. The next frame has the new field's DOM node.
  const reveal = useCallback(
    (entry: Entry) => {
      doc.choose(entry.id);
      requestAnimationFrame(() => {
        if (doc.selected.id !== entry.id) return;
        // WebKit can focus a field outside the viewport after switching inventories.
        const field = document.getElementById(entry.item);
        field?.focus({ preventScroll: true });
        field?.scrollIntoView?.({ block: 'center', inline: 'nearest' });
      });
    },
    [doc],
  );
  return (
    <aside class="panel review">
      <div class="scope" data-testid="review-scope">
        <div class="bar">
          <h2>{t.changes}</h2>
          <b class="count">{count(t, fieldCount)}</b>
          {armyWarning && (
            <span id="army-growth" class="army-indicator" data-testid="army-growth-indicator">
              {armyWarning}
            </span>
          )}
        </div>
        <div>
          <span>{t.editedBuildings}</span>
          <b>{changed.length + posts.length}</b>
        </div>
        <div>
          <span>{t.editedPlayers}</span>
          <b>{owners.size}</b>
        </div>
      </div>
      <div class="actions">
        <button data-testid="undo" disabled={!session.canUndo} onClick={() => doc.undo()}>
          <Glyph name="back" />
          {t.undo}
        </button>
        <button data-testid="reset" disabled={!canReset} onClick={() => doc.reset()}>
          {doc.militaryMode ? t.posts.restore : t.restore}
        </button>
      </div>
      <div data-testid="changes" class="entries">
        <ArmyChanges index={index} rows={armies} />
        <Edits doc={doc} buildings={changed} select={reveal} />
        <PostEdits doc={doc} groups={posts} />
      </div>
      {notice && (
        <p class="notice" data-testid={notice.id}>
          {notice.text}
        </p>
      )}
      {firstInvalid && (
        <div class="problem" data-testid="invalid">
          <span role="alert">{t.invalid}</span>
          <button type="button" data-testid="first-invalid" onClick={() => reveal(firstInvalid)}>
            {t.firstInvalid}
          </button>
        </div>
      )}
      <ExportPanel doc={doc} armyWarning={armyWarning} />
    </aside>
  );
}
