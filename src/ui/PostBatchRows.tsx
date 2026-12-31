import { useContext } from 'preact/hooks';
import type { PostBatchPreview } from '../domain/PostBatchPreview';
import { batch } from '../i18n/batch';
import type { Language } from '../i18n/Language';
import { Locale } from '../i18n/locale';
import { playerColor } from '../map/playerColor';
import type { EditorProps } from './EditorProps';
import { Glyph } from './Glyph';
import { postBatchLabel } from './postBatchLabels';

/**
 * Match each preview outcome to its map marker, including posts outside the
 * selected player's scope when numbering. The scroll area is keyboard accessible
 * and stays outside the live totals to avoid reading the entire directory aloud.
 * @param props - Document and the current proposal, still awaiting confirmation.
 * @returns A compact directory or an explanation for an empty selection.
 */
export function PostBatchRows({ doc, plan }: EditorProps & { plan: PostBatchPreview }) {
  const t = useContext(Locale);
  if (!plan.selected) return <p class="notice">{batch[t.locale as Language].none}</p>;
  return (
    <ul class="batch-rows" aria-label={t.buildings} tabIndex={0}>
      {plan.rows.map((row) => {
        const post = doc.session.military.get(row.id);
        return (
          <li key={row.id} data-testid={'batch-row-' + row.id} data-status={row.status}>
            <span class="pin" style={{ backgroundColor: playerColor(post.owner) }}>
              {row.marker}
            </span>
            <div class="batch-place">
              <strong>{t.posts[post.type]}</strong>
              <small>
                {doc.index.ownerLabel(post.owner, t)} · ({post.x}, {post.y})
              </small>
            </div>
            <div class="batch-outcome">
              {row.status === 'restricted' && <Glyph name="lock" />}
              <span>
                <span class="sr">{t.postBatch[row.status]} · </span>
                {postBatchLabel(row, plan.operation, post, doc.edition, t)}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
