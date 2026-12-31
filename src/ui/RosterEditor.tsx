import { useContext, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Locale } from '../i18n/locale';
import type { Dictionary } from '../i18n/Dictionary';
import type { Language } from '../i18n/Language';
import { roster } from '../i18n/roster';
import { vacancies } from '../domain/postRules';
import type { MilitaryBuilding } from '../model/MilitaryBuilding';
import { militaryRanks as ranks } from '../model/militaryRanks';
import { icon } from '../icons/icon';
import { Glyph } from './Glyph';
import { inventoryLabels } from './inventoryLabels';
import { isLatestPostEdit, postReceipt, type PostReceipt } from './postReceipt';
import type { PostProps } from './PostProps';
import type { RankChoice } from './RankChoice';
import type { RankFieldProps } from './RankFieldProps';

/**
 * Respect each rank limit even when the building still has space.
 * @param post - Current garrison with known rank counts.
 * @param rank - Physical rank index, from private to general.
 * @returns True if another soldier may hold this rank.
 */
function rankAvailable(post: MilitaryBuilding, rank: number): boolean {
  return post.ranks![rank]! < (post.rankLimits?.[rank] ?? post.capacity);
}

/**
 * Keep the recruitment row and its focus target subject to the same rules.
 * @param post - Current editable garrison.
 * @returns A free place, a message about exhausted ranks, or no recruitment controls.
 */
function recruitment(post: MilitaryBuilding) {
  if (!post.editableCount || !vacancies(post)) return 'closed';
  return ranks.some((_, i) => rankAvailable(post, i)) ? 'open' : 'limited';
}

/**
 * Rebuild the display position after the confirmed counts have been sorted.
 * Within each rank, protected soldiers follow the editable ones. A new recruit
 * can always be found before that protected group.
 * @param post - Updated building, including the latest rank limits.
 * @param choice - Action that just changed the roster.
 * @returns A valid slot for the next key press, even after filling the last place.
 */
function nextSlot(post: MilitaryBuilding, choice: RankChoice): number {
  if (choice.to < 0) return Math.min(choice.slot, post.present! - 1);
  if (choice.from < 0 && recruitment(post) === 'open') return post.present!;
  return post.ranks!.slice(0, choice.to).reduce((total, count) => total + count, 0);
}

/**
 * Describe both sides of a rank change without relying on the pronunciation
 * of an arrow. Read the ranks from the command because the roster is sorted
 * again after confirmation and the old slot can belong to another soldier.
 * @param choice - Pending or confirmed action in this building.
 * @param t - Current interface catalog.
 * @param edition - Detected format, which determines the localized rank names.
 * @returns A description for confirmation and feedback, or nothing for other actions.
 */
function rankTransition(
  choice: RankChoice | undefined,
  t: Dictionary,
  edition: PostProps['doc']['edition'],
): string | undefined {
  if (!choice || choice.from < 0 || choice.to < 0) return undefined;
  const r = roster[t.locale as Language];
  const labels = inventoryLabels(t, edition);
  const from = labels[ranks[choice.from]!];
  const to = labels[ranks[choice.to]!];
  return `${r.previousRank}: ${from}. ${r.newRank}: ${to}.`;
}

/**
 * Name the pending command explicitly so removal cannot be mistaken for promotion.
 * @param props - Confirmed rank, optional preview and local action handlers.
 * @returns One action for a recruit or changed resident, or no controls for an unchanged resident.
 */
function RankActions({
  doc,
  rank,
  choice,
  confirm,
  cancel,
}: Pick<RankFieldProps, 'doc' | 'rank' | 'choice' | 'confirm' | 'cancel'>) {
  const t = useContext(Locale);
  const empty = rank < 0;
  if (!empty && !choice) return null;
  const description = rankTransition(choice, t, doc.edition);
  const action = empty
    ? t.posts.add
    : choice!.to < 0
      ? t.posts.remove
      : roster[t.locale as Language].change;
  return (
    <div class="rank-actions">
      <button
        type="button"
        class="primary"
        data-testid={empty ? 'post-add-confirm' : 'post-rank-confirm'}
        aria-describedby={description ? 'rank-change' : undefined}
        disabled={!choice}
        onClick={confirm}
      >
        {action}
      </button>
      {description && (
        <span class="sr" id="rank-change">
          {description}
        </span>
      )}
      {choice && (
        <button type="button" data-testid="post-rank-cancel" onClick={cancel}>
          {t.cancel}
        </button>
      )}
    </div>
  );
}

/**
 * Render one native selector without attaching a document command to change events.
 * Keep the current insignia visible while previewing another rank or removal.
 * @param props - Building, row and handlers for one reversible local choice.
 * @returns A rank menu with its explicit action and cancellation controls.
 */
function RankField({ doc, post, rank, slot, choice, select, cancel, confirm }: RankFieldProps) {
  const t = useContext(Locale);
  const p = t.posts;
  const r = roster[t.locale as Language];
  const labels = inventoryLabels(t, doc.edition);
  const empty = rank < 0;
  const target = choice?.to ?? rank;
  const name = empty ? r.recruit : p.soldier + ' ' + (slot + 1);
  return (
    <div class="rank-field" data-pending={!!choice}>
      <label class="post-soldier">
        {empty ? <span aria-hidden="true">+</span> : <img src={icon(ranks[rank]!)} alt="" />}
        <span>
          {name}
          {choice && !empty && ' · ' + labels[ranks[rank]!]}
        </span>
        <select
          data-roster-slot={slot}
          aria-label={empty ? r.recruit : p.rank + ' · ' + name}
          aria-describedby="rank-hint"
          data-testid={empty ? 'post-add' : 'post-rank-' + slot}
          value={target}
          onChange={(e) => select({ slot, from: rank, to: Number(e.currentTarget.value) })}
        >
          {empty && (
            <option value="-1" disabled>
              {p.rank}
            </option>
          )}
          {ranks.map((key, i) => (
            <option key={key} value={i} disabled={i !== rank && !rankAvailable(post, i)}>
              {labels[key]}
            </option>
          ))}
          {!empty && post.editableCount && post.present! > 1 && (
            <option value="-1">{p.remove}</option>
          )}
        </select>
      </label>
      <RankActions doc={doc} rank={rank} choice={choice} confirm={confirm} cancel={cancel} />
    </div>
  );
}

/**
 * Keep menu navigation separate from the shared document history. One choice
 * can be pending at a time. Any intervening edit invalidates both a pending
 * choice and the shortcut for undoing a previously confirmed operation.
 * @param props - Selected building with editable, verified ranks and document commands.
 * @returns Editable rows, protected soldiers and feedback on the latest action.
 */
export function RosterEditor({ doc, post }: PostProps) {
  const t = useContext(Locale);
  const r = roster[t.locale as Language];
  const labels = inventoryLabels(t, doc.edition);
  const list = useRef<HTMLDivElement>(null);
  const focus = useRef<number>();
  const [pending, setPending] = useState<PostReceipt<RankChoice>>();
  const [last, setLast] = useState<PostReceipt<RankChoice>>();
  const choice = pending && isLatestPostEdit(doc, pending) ? pending.value : undefined;
  const applied = last && isLatestPostEdit(doc, last) ? last.value : undefined;
  const announcement = rankTransition(applied, t, doc.edition);
  const availability = recruitment(post);

  // The committed revision can remove the focused button or move the rank.
  // Wait for that DOM update without stealing focus on unrelated renders.
  useLayoutEffect(() => {
    if (focus.current !== undefined) {
      list
        .current!.querySelector<HTMLElement>('[data-roster-slot="' + focus.current + '"]')!
        .focus();
      focus.current = undefined;
    }
  });

  /**
   * Replace the previous local choice without creating an undo entry.
   * @param selection - Row and target currently shown by the browser.
   * @returns Nothing. Restoring the original rank dismisses the action.
   */
  function select(selection: RankChoice) {
    setPending(selection.to === selection.from ? undefined : postReceipt(doc, selection));
  }

  /**
   * Apply both sides of a promotion in one command, including at full capacity.
   * @returns Nothing. Stale activations are ignored before touching the document.
   */
  function confirm() {
    if (!pending || !doc.militaryMode || doc.post !== post || !isLatestPostEdit(doc, pending))
      return;
    const { from, to } = pending.value;
    const counts = [...post.ranks!];
    if (from >= 0) counts[from] = counts[from]! - 1;
    if (to >= 0) counts[to] = counts[to]! + 1;
    doc.editPost({ ranks: counts });
    focus.current = nextSlot(doc.post, pending.value);
    setLast(postReceipt(doc, pending.value));
    setPending(undefined);
  }

  const rows = post.ranks!.flatMap((count, rank) =>
    Array.from({ length: count }, (_, index) => ({
      rank,
      equipped: index >= count - (post.armoredRanks?.[rank] ?? 0),
    })),
  );
  if (availability === 'open') rows.push({ rank: -1, equipped: false });
  return (
    <>
      {rows.some((row) => !row.equipped) && (
        <p class="post-advice" id="rank-hint">
          {r.hint}
        </p>
      )}
      <div class="soldier-list" ref={list}>
        {rows.map(({ rank, equipped }, slot) =>
          equipped ? (
            <div
              class="post-soldier equipped-soldier"
              data-testid={'equipped-' + slot}
              key={slot}
              tabIndex={-1}
              data-roster-slot={slot}
            >
              <img src={icon('armor')} alt="" />
              <span>
                {t.posts.soldier} {slot + 1}
              </span>
              <b>
                {labels[ranks[rank]!]} · {t.posts.armor}
              </b>
            </div>
          ) : (
            <RankField
              key={slot}
              doc={doc}
              post={post}
              rank={rank}
              slot={slot}
              choice={choice?.slot === slot ? choice : undefined}
              select={select}
              confirm={confirm}
              cancel={() => {
                focus.current = slot;
                setPending(undefined);
              }}
            />
          ),
        )}
      </div>
      {availability === 'limited' && <p class="post-advice">{t.posts.rankLimit}</p>}
      <div class="rank-receipt" role="status" aria-atomic="true">
        {applied && (
          <>
            {announcement && <span class="sr">{announcement}</span>}
            <strong aria-hidden={!!announcement}>
              {applied.from < 0
                ? labels[ranks[applied.to]!] + ' +1'
                : labels[ranks[applied.from]!] +
                  (applied.to < 0 ? ' −1' : ' → ' + labels[ranks[applied.to]!])}
            </strong>
            <button
              type="button"
              data-testid="post-rank-undo"
              onClick={() => {
                if (!doc.militaryMode || doc.post !== post || !isLatestPostEdit(doc, last!)) return;
                focus.current = applied.slot;
                doc.undo();
              }}
            >
              <Glyph name="back" />
              <span>{r.undo}</span>
            </button>
          </>
        )}
      </div>
    </>
  );
}
