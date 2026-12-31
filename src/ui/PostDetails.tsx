import { RosterEditor } from './RosterEditor';
import { ArmorPanel } from './ArmorPanel';
import { useContext } from 'preact/hooks';
import { numbers } from '../i18n/numbers';
import { Locale } from '../i18n/locale';
import { inventoryLabels } from './inventoryLabels';
import { militaryRanks as ranks } from '../model/militaryRanks';
import { canToggleDelivery, coinLimit, vacancies } from '../domain/postRules';
import { fraction, deliveryLabel, orderHint } from './postLabels';
import { postLockMessage } from './postLocks';
import { PostBadge } from './PostBadge';
import { icon } from '../icons/icon';
import { Glyph } from './Glyph';
import type { PostProps } from './PostProps';

/** Reserve space for ordered coins. Show permanent locks as text, but keep
 * the switch visible if lowering stock can restore pending deliveries.
 * @param props - Selected post and session command target.
 * @returns On-site coins, incoming orders and delivery policy.
 */
function CoinPanel({ doc, post }: PostProps) {
  const t = useContext(Locale);
  const p = t.posts;
  const label = inventoryLabels(t, doc.edition).coins;
  const min = post.minimumCoins ?? 0;
  const limit = coinLimit(post);
  const hint = orderHint(post, t);
  return (
    <section class="panel post-coins">
      <div class="bar">
        <h2>
          <img src={icon('coins')} alt="" />
          {label}
        </h2>
        <strong data-testid="coin-total">{fraction(post.coins, post.coinCapacity)}</strong>
      </div>
      <div class="coin-controls">
        {post.editableCoins && (
          <label>
            {label}
            <select
              data-testid="post-coins"
              aria-describedby={post.incomingCoins ? 'post-coin-limit' : undefined}
              value={post.coins!}
              onChange={(e) => doc.editPost({ coins: Number(e.currentTarget.value) })}
            >
              {Array.from({ length: limit - min + 1 }, (_, i) => (
                <option key={i} value={min + i}>
                  {min + i}
                </option>
              ))}
            </select>
          </label>
        )}
        <div>
          <small>{p.orders}</small>
          <b data-testid="ordered-coins">{post.incomingCoins ?? p.unknown}</b>
        </div>
        <div>
          <small>{p.delivery}</small>
          {post.editableDelivery ? (
            <label class="post-toggle">
              <input
                type="checkbox"
                data-testid="post-delivery"
                aria-label={p.delivery}
                aria-describedby={hint ? 'post-orders-hint' : undefined}
                disabled={!canToggleDelivery(post)}
                checked={post.acceptsCoins!}
                onChange={(e) => doc.editPost({ acceptsCoins: e.currentTarget.checked })}
              />
              {deliveryLabel(post, t)}
            </label>
          ) : (
            <b>{deliveryLabel(post, t)}</b>
          )}
        </div>
      </div>
      {post.editableCoins && !!post.incomingCoins && (
        <p id="post-coin-limit" class="post-advice capacity-note" data-testid="post-coin-limit">
          {numbers(t, p.coinLimit, { limit, capacity: post.coinCapacity! })}
        </p>
      )}
      {hint && (
        <p id="post-orders-hint" data-testid="post-orders-hint" role="status" class="post-advice">
          {hint}
        </p>
      )}
    </section>
  );
}

/** Show rank totals even for protected troops, but create selectors only
 * where the decoder can update the underlying garrison safely.
 * @param props - The selected military building.
 * @returns Rank summary and available changes.
 */
function Roster({ doc, post }: PostProps) {
  const t = useContext(Locale);
  const labels = inventoryLabels(t, doc.edition);
  if (!post.ranks) return <p>{t.posts.unknown}</p>;
  return (
    <>
      <div class="post-ranks" data-testid="post-ranks">
        {ranks.map((key, i) => (
          <div key={key}>
            <img src={icon(key)} alt="" />
            <b>{post.ranks![i]}</b>
            <small>{labels[key]}</small>
          </div>
        ))}
      </div>
      {post.editableRanks && <RosterEditor doc={doc} post={post} />}
    </>
  );
}

/** Separate present soldiers, claims and remaining space so a reinforcement
 * cannot be mistaken for an empty bed on the map.
 * @param props - Active post and parent document.
 * @returns Post heading, capacity breakdown, ranks and coin controls.
 */
export function PostDetails({ doc, post }: PostProps) {
  const t = useContext(Locale);
  const p = t.posts;
  const lock = postLockMessage(post, doc.edition, p);
  const meters = [
    [p.present, post.present],
    [p.reserved, post.reserved],
    [p.vacant, vacancies(post)],
  ] as const;
  return (
    <div class="inventory post-details" id="post-details" tabIndex={-1} data-testid="post-details">
      <div class="post-heading">
        <PostBadge type={post.type} />
        <div>
          <span>{doc.index.ownerLabel(post.owner, t)}</span>
          <h2>
            {p[post.type]} · {post.x}, {post.y}
          </h2>
        </div>
        <nav>
          <a href="#overview">{t.map}</a>
          <a href="#review">{t.changes}</a>
        </nav>
      </div>
      <section class="panel post-troops">
        <div class="bar">
          <h2>{p.garrison}</h2>
          <strong data-testid="post-total">{fraction(post.present, post.capacity)}</strong>
        </div>
        <div class="post-spaces" aria-hidden="true">
          {Array.from({ length: post.capacity }, (_, i) => (
            <i
              key={i}
              class={
                i < (post.present ?? 0)
                  ? 'inside'
                  : i < (post.present ?? 0) + (post.reserved ?? 0)
                    ? 'reserved'
                    : ''
              }
            />
          ))}
        </div>
        <dl class="post-meters">
          {meters.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value ?? '?'}</dd>
            </div>
          ))}
        </dl>
        <div class="post-claims">
          {(['incoming', 'deployed', 'defenders'] as const).map((key) =>
            post[key] ? (
              <span key={key}>
                {p[key]} <b>{post[key]}</b>
              </span>
            ) : null,
          )}
        </div>
        {post.editableCount && !!post.reserved && (
          <p class="post-advice capacity-note" data-testid="post-troop-limit">
            {numbers(t, p.troopLimit, {
              limit: post.capacity - post.reserved,
              capacity: post.capacity,
            })}
          </p>
        )}
        <Roster doc={doc} post={post} />
        {post.editableRanks && <p class="post-advice">{p.reassign}</p>}
      </section>
      <CoinPanel doc={doc} post={post} />
      {post.armorCapacity !== undefined && <ArmorPanel doc={doc} post={post} />}
      {lock && (
        <p class="notice post-lock" data-testid="post-lock">
          <Glyph name="lock" />
          {lock}
        </p>
      )}
    </div>
  );
}
