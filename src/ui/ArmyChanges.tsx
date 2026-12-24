import { useContext } from 'preact/hooks';
import { ARMY_WARNING_THRESHOLD } from '../domain/summarizeStock';
import { Locale } from '../i18n/locale';
import { count, numbers } from '../i18n/numbers';
import type { ArmyChangesProps } from './ArmyChangesProps';

/**
 * Show signed changes across each player's storage and garrisons. The review
 * warns about growth spread over several inventories, even when none of the
 * individual buildings would show its own warning. The advisory never blocks
 * an otherwise valid export.
 * @param props - Player labels and the net changes already calculated for the review.
 * @returns Player totals in map order, or no panel when all changes net to zero.
 */
export function ArmyChanges({ index, rows }: ArmyChangesProps) {
  const t = useContext(Locale);
  if (!rows.length) return null;

  return (
    <section class="army-changes" aria-label={t.armyChange}>
      <h3>{t.armyChange}</h3>
      <dl>
        {rows.map(({ owner, delta, warn }) => (
          <div key={owner}>
            <dt>{index.ownerLabel(owner, t)}</dt>
            <dd data-testid={'army-change-' + owner}>
              {delta === null ? t.fix : (delta > 0 ? '+' : '') + count(t, delta)}
            </dd>
            {warn && (
              <dd class="notice" role="status" data-testid={'army-growth-warning-' + owner}>
                {numbers(t, t.armyGrowthWarning, { limit: ARMY_WARNING_THRESHOLD })}
              </dd>
            )}
          </div>
        ))}
      </dl>
    </section>
  );
}
