import { useContext, useRef, useState } from 'preact/hooks';
import { Locale } from '../i18n/locale';
import { count } from '../i18n/numbers';
import type { PostOperation } from '../domain/PostOperation';
import type { PostBatchPreview } from '../domain/PostBatchPreview';
import { militaryRanks } from '../model/militaryRanks';
import { inventoryLabels } from './inventoryLabels';
import { Glyph } from './Glyph';
import type { EditorProps } from './EditorProps';

const actions = {
  coins: ['addCoin', 'fillCoins', 'clearCoins', 'enableCoins', 'disableCoins'],
  garrison: ['addSoldier', 'fillRanks', 'generals', 'privates', 'oneDefender'],
  armor: ['addArmor', 'fillArmor', 'clearArmor', 'enableArmor', 'disableArmor'],
} as const satisfies Record<string, readonly PostOperation[]>;

/** Present the action and scope again in full, even if a narrow select truncates its value.
 * @param props - Document and the exact immutable proposal to submit.
 * @returns Building counts, affected quantities and a single confirmation.
 */
function Preview({
  doc,
  plan,
  close,
}: EditorProps & { plan: PostBatchPreview; close: () => void }) {
  const t = useContext(Locale);
  const b = t.postBatch;
  const labels = inventoryLabels(t, doc.edition);
  const { operation, owner, rank } = plan;
  const units = {
    addCoin: labels.coins,
    fillCoins: labels.coins,
    clearCoins: labels.coins,
    enableCoins: b.switches,
    disableCoins: b.switches,
    addSoldier: t.soldiers,
    fillRanks: t.soldiers,
    generals: t.soldiers,
    privates: t.soldiers,
    oneDefender: t.soldiers,
    addArmor: t.posts.armor,
    fillArmor: t.posts.armor,
    clearArmor: t.posts.armor,
    enableArmor: b.switches,
    disableArmor: b.switches,
  } satisfies Record<PostOperation, string>;
  return (
    <div class="batch-preview" data-testid="batch-preview">
      <div role="status" aria-atomic="true">
        <strong>
          {b[operation]}
          {rank !== undefined && ' · ' + labels[militaryRanks[rank]!]}{' '}
        </strong>
        <p class="batch-target">{owner === 'all' ? b.everyone : doc.index.ownerLabel(owner, t)}</p>
        <dl>
          {(['selected', 'changed', 'restricted', 'unchanged'] as const).map((key) => (
            <div key={key}>
              <dt>{b[key]}</dt>
              <dd data-testid={'batch-' + key}>{count(t, plan[key])}</dd>
            </div>
          ))}
        </dl>
        <p class="batch-result">
          {units[operation]} · {b.affected} <b data-testid="batch-units">{count(t, plan.units)}</b>
        </p>
        <small>
          {t.posts.reserved} · {plan.reserved === null ? t.posts.unknown : count(t, plan.reserved)}.{' '}
          {b.safe}
        </small>
        {operation === 'disableCoins' && doc.edition === 'gold' && (
          <p class="post-advice">{t.posts.gold}</p>
        )}
      </div>
      <button
        class="primary"
        data-testid="batch-apply"
        disabled={!plan.changed}
        onClick={() => {
          doc.applyPosts(plan);
          close();
        }}
      >
        <Glyph name="check" />
        {b.apply} · {count(t, plan.changed)}
      </button>
    </div>
  );
}

/** Narrow the visible map to a player before allowing any operation. A player filter
 * already supplies explicit consent. Removing that filter remounts this form so a
 * previous multi-player choice can never silently expand to the full map.
 * @param props - Current document and callback to dismiss a completed batch.
 * @returns Scope and action controls with an up-to-date preview.
 */
function BatchForm({ doc, close }: EditorProps & { close: () => void }) {
  const t = useContext(Locale);
  const b = t.postBatch;
  const labels = inventoryLabels(t, doc.edition);
  const filter = doc.postFilters.owner;
  const [owner, selectOwner] = useState<PostBatchPreview['owner'] | undefined>(filter);
  const [operation, selectAction] = useState<PostOperation>();
  const [rank, selectRank] = useState(4);
  const recruit = operation === 'addSoldier' || operation === 'fillRanks';
  const posts = doc.session.military.posts;
  const owners = [...new Set(posts.map((post) => post.owner))].sort((a, b) => a - b);
  const groups = { coins: labels.coins, garrison: t.posts.garrison, armor: t.posts.armor };
  const kinds = Object.keys(actions) as (keyof typeof actions)[];
  const leather = posts.some((post) => post.armorCapacity !== undefined);
  return (
    <div class="batch-form">
      <div class="batch-inputs">
        <label>
          {t.player}
          <select
            data-testid="batch-owner"
            value={owner ?? ''}
            disabled={filter !== undefined}
            onChange={(e) =>
              selectOwner(e.currentTarget.value === 'all' ? 'all' : Number(e.currentTarget.value))
            }
          >
            <option value="" disabled>
              {b.choose}
            </option>
            {owners.map((id) => (
              <option key={id} value={id}>
                {doc.index.ownerLabel(id, t)}
              </option>
            ))}
            {filter === undefined && <option value="all">{t.posts.allPlayers}</option>}
          </select>
        </label>
        <label>
          {b.action}
          <select
            data-testid="batch-action"
            value={operation ?? ''}
            onChange={(e) => selectAction(e.currentTarget.value as PostOperation)}
          >
            <option value="" disabled>
              {b.choose}
            </option>
            {kinds
              .filter((key) => key !== 'armor' || leather)
              .map((key) => (
                <optgroup key={key} label={groups[key]}>
                  {actions[key].map((action) => (
                    <option key={action} value={action}>
                      {b[action]}
                    </option>
                  ))}
                </optgroup>
              ))}
          </select>
        </label>
        {recruit && (
          <label>
            {t.posts.rank}
            <select
              data-testid="batch-rank"
              value={rank}
              onChange={(e) => selectRank(Number(e.currentTarget.value))}
            >
              {militaryRanks.map((id, i) => (
                <option key={id} value={i}>
                  {labels[id]}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {owner !== undefined && operation ? (
        <Preview
          doc={doc}
          plan={doc.previewPosts(owner, operation, recruit ? rank : undefined)}
          close={close}
        />
      ) : (
        <small>{b.scope}</small>
      )}
    </div>
  );
}

/** Keep the map compact until the user asks for multi-building commands.
 * @param props - The document owning the current map and undo history.
 * @returns An accessible disclosure. Closing it discards unconfirmed selections.
 */
export function PostBatch({ doc }: EditorProps) {
  const t = useContext(Locale);
  const [open, toggle] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <div class="post-batch">
      <button
        ref={trigger}
        data-testid="post-batch"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        <Glyph name="fort" />
        {t.postBatch.title}
        <span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      {open && (
        <BatchForm
          doc={doc}
          close={() => {
            toggle(false);
            trigger.current!.focus();
          }}
        />
      )}
    </div>
  );
}
