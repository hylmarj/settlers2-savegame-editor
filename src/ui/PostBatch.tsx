import { useContext, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Dictionary } from '../i18n/Dictionary';
import { Locale } from '../i18n/locale';
import { count } from '../i18n/numbers';
import { postMeasure, type PostMeasure, type PostOperation } from '../domain/PostOperation';
import type { PostBatchPreview } from '../domain/PostBatchPreview';
import { militaryRanks } from '../model/militaryRanks';
import { inventoryLabels } from './inventoryLabels';
import { Glyph } from './Glyph';
import type { EditorProps } from './EditorProps';
import { batch } from '../i18n/batch';
import type { Language } from '../i18n/Language';
import { PostBatchRows } from './PostBatchRows';
import type { PostBatchFormProps } from './PostBatchFormProps';
import { isLatestPostEdit, postReceipt, type PostReceipt } from './postReceipt';

const actions = {
  coins: ['addCoin', 'fillCoins', 'clearCoins', 'enableCoins', 'disableCoins'],
  garrison: ['addSoldier', 'fillRanks', 'generals', 'privates', 'oneDefender'],
  armor: ['addArmor', 'fillArmor', 'clearArmor', 'enableArmor', 'disableArmor'],
} as const satisfies Record<string, readonly PostOperation[]>;

/**
 * Focus moves from Apply to Undo and back to the batch toggle. A held key
 * must not activate the next button before the user releases it.
 * @param event - Key press on a button that can receive focus after a command.
 * @returns Nothing. A fresh Enter press keeps its native activation behavior.
 */
function ignoreRepeatedEnter(event: KeyboardEvent): void {
  if (event.key === 'Enter' && event.repeat) event.preventDefault();
}

/**
 * Keep recruitment ranks in the confirmation and the receipt even after the
 * form closes. Read the current catalog so changing language updates both.
 * @param plan - Proposed or most recently accepted batch.
 * @param edition - Current game, which determines military rank names.
 * @param t - Active translations.
 * @returns A complete localized operation name.
 */
function actionName(
  plan: PostBatchPreview,
  edition: EditorProps['doc']['edition'],
  t: Dictionary,
): string {
  const name = t.postBatch[plan.operation];
  if (plan.rank === undefined) return name;
  return name + ' · ' + inventoryLabels(t, edition)[militaryRanks[plan.rank]!];
}

/** Present the action and scope again in full, even if a narrow select truncates its value.
 * @param props - Document and the exact immutable proposal to submit.
 * @returns Building counts, affected quantities and a single confirmation.
 */
function Preview({ doc, plan, onApply }: PostBatchFormProps & { plan: PostBatchPreview }) {
  const t = useContext(Locale);
  const b = t.postBatch;
  const labels = inventoryLabels(t, doc.edition);
  const { operation, owner } = plan;
  const units = {
    coins: labels.coins,
    armor: t.posts.armor,
    acceptsCoins: b.switches,
    acceptsArmor: b.switches,
    present: t.soldiers,
    generals: t.soldiers,
    privates: t.soldiers,
  } satisfies Record<PostMeasure, string>;
  const action = actionName(plan, doc.edition, t);
  return (
    <div class="batch-preview" data-testid="batch-preview">
      <div role="status" aria-atomic="true">
        <strong>{action}</strong>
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
          {units[postMeasure[operation]]} · {b.affected}{' '}
          <b data-testid="batch-units">{count(t, plan.units)}</b>
        </p>
        <small>
          {t.posts.reserved} · {plan.reserved === null ? t.posts.unknown : count(t, plan.reserved)}.{' '}
          {b.safe}
        </small>
        {operation === 'disableCoins' && doc.edition === 'gold' && (
          <p class="post-advice">{t.posts.gold}</p>
        )}
      </div>
      <PostBatchRows doc={doc} plan={plan} />
      <button
        class="primary"
        data-testid="batch-apply"
        disabled={!plan.changed}
        onClick={() => onApply(plan)}
      >
        <Glyph name="check" />
        <span>
          {action} · {t.buildings} {count(t, plan.changed)} / {count(t, plan.selected)}
        </span>
      </button>
    </div>
  );
}

/** Narrow the visible map to a player before allowing any operation. A player filter
 * already supplies explicit consent. Removing that filter remounts this form so a
 * previous multi-player choice can never silently expand to the full map.
 * @param props - Current document and callback to confirm the visible batch.
 * @returns Scope and action controls with an up-to-date preview.
 */
function BatchForm({ doc, onApply }: PostBatchFormProps) {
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
          onApply={onApply}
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
  const messages = batch[t.locale as Language];
  const [open, toggle] = useState(false);
  const [receipt, record] = useState<PostReceipt<PostBatchPreview | null>>();
  const trigger = useRef<HTMLButtonElement>(null);
  const undo = useRef<HTMLButtonElement>(null);
  const latest = receipt && isLatestPostEdit(doc, receipt) ? receipt : undefined;
  useLayoutEffect(() => {
    if (receipt) (undo.current ?? trigger.current!).focus();
  }, [receipt]);
  return (
    <div class="post-batch">
      <button
        ref={trigger}
        onKeyDown={ignoreRepeatedEnter}
        data-testid="post-batch"
        aria-expanded={open}
        onClick={() => {
          record(undefined);
          toggle(!open);
        }}
      >
        <Glyph name="fort" />
        {t.postBatch.title}
        <span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      {open && (
        <BatchForm
          doc={doc}
          onApply={(plan) => {
            if (doc.applyPosts(plan)) {
              record(postReceipt(doc, plan));
              toggle(false);
            }
          }}
        />
      )}
      {latest && (
        <div class="batch-receipt" data-testid="batch-receipt">
          <div role="status" aria-atomic="true">
            {latest.value ? (
              <>
                <strong>{actionName(latest.value, doc.edition, t)}</strong>
                <p>
                  {messages.changed} · {count(t, latest.value.changed)} /{' '}
                  {count(t, latest.value.selected)}
                </p>
              </>
            ) : (
              messages.undone
            )}
          </div>
          {latest.value && (
            <button
              ref={undo}
              onKeyDown={ignoreRepeatedEnter}
              data-testid="batch-undo"
              onClick={() => {
                if (isLatestPostEdit(doc, latest)) {
                  doc.undo();
                  record(postReceipt(doc, null));
                }
              }}
            >
              <Glyph name="back" />
              <span>{messages.undo}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
