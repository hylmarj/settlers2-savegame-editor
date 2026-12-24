import { useContext } from 'preact/hooks';
import { Locale } from '../i18n/locale';
import { militaryRanks as ranks } from '../model/militaryRanks';
import type { EditorProps } from './EditorProps';
import { inventoryLabels } from './inventoryLabels';
import { deliveryLabel } from './postLabels';

/** Summarize actual changes, including both sides of a promotion.
 * @param doc - Open document owning the original and revised garrisons.
 * @returns One group per edited post, in stable source order.
 */
export function postGroups(doc: EditorProps['doc']) {
  const ledger = doc.session.military;
  return ledger.changes.map(({ id }) => {
    const before = ledger.original(id);
    const post = ledger.get(id);
    const fields = (['coins', 'delivery', ...ranks] as const).filter((key) => {
      if (key === 'coins') return before.coins !== post.coins;
      if (key === 'delivery') return before.acceptsCoins !== post.acceptsCoins;
      const i = ranks.indexOf(key);
      return before.ranks?.[i] !== post.ranks?.[i];
    });
    return { before, post, fields };
  });
}

/** Jump to an edited post from either view without losing the previous map selection.
 * @param props - Resolved change groups and the owning session.
 * @returns Military rows for the shared review panel.
 */
export function PostEdits({
  doc,
  groups,
}: EditorProps & { groups: ReturnType<typeof postGroups> }) {
  const t = useContext(Locale);
  const labels = inventoryLabels(t, doc.edition);
  return (
    <>
      {groups.map(({ post, before, fields }) => (
        <section class="edit-group" key={post.id}>
          <button
            class="edit-toggle"
            data-testid={'review-post-' + post.id}
            onClick={() => {
              doc.choosePost(post.id);
              requestAnimationFrame(() => document.getElementById('post-details')?.focus());
            }}
          >
            <span>
              {doc.index.ownerLabel(post.owner, t)} · {t.posts[post.type]} ({post.x}, {post.y})
            </span>
            <b>{fields.length}</b>
          </button>
          {fields.map((key) => {
            if (key === 'delivery')
              return (
                <div key={key} class="change">
                  <span>{t.posts.delivery}</span>
                  <b>
                    {deliveryLabel(before, t)} → {deliveryLabel(post, t)}
                  </b>
                  {before.incomingCoins !== post.incomingCoins && (
                    <small class="order-delta">
                      {t.posts.orders}{' '}
                      <b>
                        {before.incomingCoins} → {post.incomingCoins}
                      </b>
                    </small>
                  )}
                </div>
              );
            const index = key === 'coins' ? -1 : ranks.indexOf(key);
            return (
              <div key={key} class="change">
                <span>{labels[key]}</span>
                <b>
                  {index < 0 ? before.coins : before.ranks![index]} →{' '}
                  {index < 0 ? post.coins : post.ranks![index]}
                </b>
              </div>
            );
          })}
        </section>
      ))}
    </>
  );
}
