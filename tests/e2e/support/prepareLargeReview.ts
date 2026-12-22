import { createDenseSave } from '../../fixtures/createDenseSave';
import type { EditorPage } from './EditorPage';

/**
 * Open a dense fixture and replace all 31 goods in consecutive storage slots.
 * A quantity of 2,100 differs from every original count. The first eight slots
 * cover all owners. Keep keyboard gestures and download checks in their own
 * scenarios since this setup dispatches DOM events without physical keystrokes.
 *
 * @param editor - A fresh page with the save picker available.
 * @param buildings - Number of inventories to edit, from 1 through 200.
 * @returns A promise resolved after the last batch has rendered.
 * @throws RangeError for a count outside the dense fixture.
 * @example await prepareLargeReview(editor, 33);
 */
export async function prepareLargeReview(editor: EditorPage, buildings: number): Promise<void> {
  if (!Number.isInteger(buildings) || buildings < 1 || buildings > 200) {
    throw new RangeError('Expected 1 to 200 buildings in the dense fixture');
  }
  await editor.load('TRANS900.DAT', createDenseSave());
  // Avoid scrolling between the map and batch controls for each inventory.
  // Yield after each action so Preact can render the next active form.
  await editor.page.evaluate(async (count) => {
    for (let id = 0; id < count; id++) {
      document.querySelector<HTMLButtonElement>(`[data-testid="row-${id}"]`)!.click();
      await Promise.resolve();
      const input = document.querySelector<HTMLInputElement>('[data-testid="amount"]')!;
      input.value = '2100';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await Promise.resolve();
      document.querySelector<HTMLButtonElement>('[data-testid="apply"]')!.click();
      await Promise.resolve();
    }
  }, buildings);
}
