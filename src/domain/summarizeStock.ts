import type { Building } from '../model/Building';
import { ranks } from '../model/items';
import type { Entry } from './Entry';
import type { SessionView } from './SessionView';
import type { StockSummary } from './StockSummary';

/** Advisory threshold for a growing garrison or net growth across a player's inventories. */
export const ARMY_WARNING_THRESHOLD = 1000;

// Each draft owns its review array. Weak keys allow discarded undo history
// and closed documents to release their summaries along with their drafts.
const summaries = new WeakMap<readonly Entry[], StockSummary>();

/**
 * Count only soldiers present in this building. An unfinished field leaves
 * the total unknown, since presenting a partial sum could hide a warning.
 *
 * @param session - Drafts belonging to the open document.
 * @param id - Storage record number to inspect.
 * @returns The complete current garrison, or null for an invalid rank.
 */
function countSoldiers(session: SessionView, id: number): number | null {
  let total = 0;
  for (const rank of ranks) {
    const quantity = session.value(id, rank);
    if (quantity === null) return null;
    total += quantity;
  }
  return total;
}

/**
 * Supply both the building overview and the inventory header from one draft.
 * The imported garrison may already exceed the warning threshold. Keeping
 * or reducing that number should leave the warning hidden.
 *
 * @param session - Current drafts, including any uncommitted typing.
 * @param building - Original building from the same document.
 * @returns A frozen snapshot shared by all readers of the same draft.
 * @throws RangeError if the building is not the original object for this slot.
 * @example
 * const stock = summarizeStock(document.session, document.selected);
 * const soldierCount = stock.army;
 */
export function summarizeStock(session: SessionView, building: Building): StockSummary {
  const stock = session.originalStock(building);
  const { id } = building;
  const revision = session.entriesFor(id);
  const cached = summaries.get(revision);
  if (cached) return cached;

  const initialArmy = ranks.reduce((total, rank) => total + stock[rank], 0);
  const army = countSoldiers(session, id);
  const summary = Object.freeze({
    logs: session.value(id, 'logs'),
    boards: session.value(id, 'boards'),
    stones: session.value(id, 'stones'),
    army,
    initialArmy,
    large: army !== null && army > ARMY_WARNING_THRESHOLD && army > initialArmy,
  });
  summaries.set(revision, summary);
  return summary;
}
