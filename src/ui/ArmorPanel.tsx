import { useContext } from 'preact/hooks';
import { Locale } from '../i18n/locale';
import { armorLimit } from '../domain/postRules';
import { icon } from '../icons/icon';
import { fraction } from './postLabels';
import type { PostProps } from './PostProps';

/** Spare armor, incoming supplies and armor already worn are distinct counters.
 * Only the game equips a soldier. A delivery reserves room even in a full post.
 * @param props - A military building from a save with Leather Economy enabled.
 * @returns On-site stock and delivery policy with legal bounds from the decoder.
 */
export function ArmorPanel({ doc, post }: PostProps) {
  const t = useContext(Locale);
  const b = t.postBatch;
  const limit = armorLimit(post);
  const minimum = post.minimumArmor ?? 0;
  const equipped = post.armoredRanks!.reduce((sum, n) => sum + n, 0);
  const state = post.acceptsArmor ? t.posts.on : t.posts.off;
  return (
    <section class="panel post-coins" data-testid="armor-panel">
      <div class="bar">
        <h2>
          <img src={icon('armor')} alt="" />
          {t.posts.armor}
        </h2>
        <strong data-testid="armor-total">{fraction(post.armor!, post.armorCapacity!)}</strong>
      </div>
      <div class="coin-controls">
        {post.editableArmor && (
          <label>
            {b.stock}
            <select
              data-testid="post-armor"
              value={post.armor}
              aria-describedby="armor-limit"
              onChange={(e) => doc.editPost({ armor: Number(e.currentTarget.value) })}
            >
              {Array.from({ length: limit - minimum + 1 }, (_, i) => (
                <option key={i} value={i + minimum}>
                  {i + minimum}
                </option>
              ))}
            </select>
          </label>
        )}
        <div>
          <small>{b.orders}</small>
          <b data-testid="ordered-armor">{post.incomingArmor}</b>
        </div>
        <div>
          <small>{b.delivery}</small>
          {post.editableArmorDelivery ? (
            <label class="post-toggle">
              <input
                type="checkbox"
                data-testid="post-armor-delivery"
                aria-label={b.delivery}
                checked={post.acceptsArmor}
                onChange={(e) => doc.editPost({ acceptsArmor: e.currentTarget.checked })}
              />
              {state}
            </label>
          ) : (
            <b>{state}</b>
          )}
        </div>
      </div>
      <div class="post-claims">
        <span>
          {b.equipped} <b data-testid="armor-equipped">{fraction(equipped, post.present)}</b>
        </span>
        {post.editableArmor && (
          <span id="armor-limit">
            {b.limit} <b data-testid="armor-limit">{limit}</b>
          </span>
        )}
      </div>
      {!!post.incomingArmor && (
        <p class="post-advice" data-testid="armor-pending">
          {t.posts.lockArmor}
        </p>
      )}
      <p class="post-advice">{b.protected}</p>
    </section>
  );
}
