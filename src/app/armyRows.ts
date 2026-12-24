import { armyChange } from '../domain/armyChange';
import { ARMY_WARNING_THRESHOLD } from '../domain/summarizeStock';
import type { ArmyRow } from './ArmyRow';
import type { EditorDocument } from './EditorDocument';

/**
 * Evaluate each affected player once so the export advisory always agrees
 * with the individual totals, even when the last player is out of view.
 * A transfer within one army contributes zero. An unfinished rank stays
 * visible for correction, without suppressing warnings for other players.
 *
 * @param doc - Open document owning the source buildings and current drafts.
 * @param owners - Distinct player IDs with edits, in directory order.
 * @returns A row for each nonzero or incomplete change, in the supplied order.
 * @example
 * const rows = armyRows(doc, new Set([0, 1]));
 * const hasWarning = rows.some(row => row.warn);
 */
export function armyRows(doc: EditorDocument, owners: ReadonlySet<number>): readonly ArmyRow[] {
  const rows: ArmyRow[] = [];
  const shifts = new Map<number, number>();
  const posts = doc.session.military;
  for (const { id, ranks } of posts.changes) {
    if (!ranks) continue;
    const { owner, present } = posts.original(id);
    shifts.set(owner, (shifts.get(owner) ?? 0) + posts.get(id).present! - present!);
  }
  for (const owner of owners) {
    const stored = armyChange(doc.session, doc.index.forOwner(owner));
    const delta = stored === null ? null : stored + (shifts.get(owner) ?? 0);
    if (delta !== 0)
      rows.push({ owner, delta, warn: delta !== null && delta > ARMY_WARNING_THRESHOLD });
  }
  return rows;
}
