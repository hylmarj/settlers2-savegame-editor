import type { Building } from '../model/Building';
import type { SessionView } from './SessionView';
import { summarizeStock } from './summarizeStock';

/**
 * Compare soldiers in one player's inventories with the original save. Moving
 * soldiers between buildings or promoting them cannot increase this total.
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
    total = army === null || total === null ? null : total + (army - initialArmy);
  }
  return total;
}
