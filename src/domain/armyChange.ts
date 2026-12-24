import { reserveIncrease } from './reserveIncrease';
import type { Building } from '../model/Building';
import type { SessionView } from './SessionView';
import { summarizeStock } from './summarizeStock';

/**
 * Count changes to available stock and extra HQ defenders separately.
 * A transfer within free stock contributes zero unless it also fills a quota.
 * Each building reuses the summary already shown in the map directory.
 *
 * @param session - Current inventory drafts, including any unfinished rank.
 * @param buildings - Distinct original building objects for one owner in this session.
 * @returns Signed net change, or null until all of this player's ranks are valid.
 * @throws RangeError if a building does not belong to this session.
 * @example
 * const delta = armyChange(doc.session, doc.index.forOwner(0));
 * if (delta !== null && delta > 0) console.log(delta);
 */
export function armyChange(session: SessionView, buildings: readonly Building[]): number | null {
  let total: number | null = 0;
  for (const building of buildings) {
    const { army, initialArmy } = summarizeStock(session, building);
    // An unfinished rank makes the total unknown. Still validate later buildings.
    if (army === null || total === null) {
      total = null;
      continue;
    }
    total += army - initialArmy;
    if (building.hqReserve)
      for (const { item, value } of session.entriesFor(building.id))
        total += reserveIncrease(building, item, value);
  }
  return total;
}
