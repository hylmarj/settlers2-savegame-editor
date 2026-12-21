import { EditSession } from '../../../src/domain/EditSession';
import type { Building } from '../../../src/model/Building';
import type { Inventory } from '../../../src/model/Inventory';
import type { ItemId } from '../../../src/model/ItemId';
import { itemIds } from '../../../src/model/items';

/**
 * Create a complete synthetic inventory without a dependency on the save reader.
 * The base is deliberately nonzero for both resources and military personnel.
 *
 * @param id - Storage index. Building ids deliberately do not match these.
 * @param counts - Item overrides for the scenario.
 * @returns A simple model with every field present.
 */
export function building(id: number, counts: Partial<Inventory> = {}): Building {
  const empty = Object.fromEntries(itemIds.map((item) => [item, 0])) as Inventory;
  return {
    id,
    buildingId: id + 30,
    owner: id === 0 ? 0 : 1,
    type: id === 0 ? 'hq' : 'warehouse',
    x: 10,
    y: 30,
    stock: { ...empty, boards: 22, stones: 34, privates: 24, ...counts },
  };
}

/**
 * Open a two-owner session with non-contiguous warehouse ids.
 *
 * @param counts - Overrides belonging only to the local player.
 * @returns A new session with the opponent always stored at index seven.
 */
export function sessionFor(counts: Partial<Inventory> = {}): EditSession {
  return new EditSession([building(0, counts), building(7, { boards: 10 })]);
}

/**
 * Capture public state so failed operations cannot hide partial changes in
 * unselected or invalid fields.
 *
 * @param session - Session under test.
 * @returns A comparable snapshot for checking transactional behavior.
 */
export function snapshot(session: EditSession) {
  return {
    fields: [0, 7].map((id) => itemIds.map((item) => session.text(id, item))),
    entries: session.entries,
    dirty: session.dirty,
    canUndo: session.canUndo,
    fingerprint: session.fingerprint(),
  };
}

/**
 * Simulate the input events caused by replacing the current selection.
 *
 * @param session - Session to edit.
 * @param id - Storage record number.
 * @param item - Field to replace.
 * @param text - Resulting text after all input events.
 * @returns Nothing. Leaves the typing gesture open until the caller commits it.
 */
export function typeText(session: EditSession, id: number, item: ItemId, text: string): void {
  session.edit(id, item, '');
  for (let length = 1; length <= text.length; length += 1) {
    session.edit(id, item, text.slice(0, length));
  }
}
