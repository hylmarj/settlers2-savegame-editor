import { expect } from '@playwright/test';
import { goldMilitaryFixture } from '../fixtures/goldMilitary';
import { militaryFixture } from '../fixtures/rttrMilitary';
import { it } from './support/scenarios';
import type { EditorPage } from './support/EditorPage';

/**
 * Simulate the original failure by tabbing into a closed menu and browsing
 * two entries. Native menus can emit change events before losing focus.
 * @param editor - Active military panel with at least two legal rank choices.
 * @param lastSlot - Index of the final resident before the recruitment menu.
 * @returns A promise resolved once navigation has left the undo stack empty.
 */
async function browseRecruits(editor: EditorPage, lastSlot: number) {
  await editor.control(`post-rank-${lastSlot}`).press('Tab');
  await expect(editor.control('post-add')).toBeFocused();
  await editor.page.keyboard.press('ArrowDown');
  await editor.page.keyboard.press('ArrowDown');
  await expect(editor.control('post-add')).toBeFocused();
  await expect(editor.control('undo')).toBeDisabled();
  await editor.expectScope(0, 0, 0);
}

it.describe('Keyboard garrison editing @military', () => {
  it.use({ localFile: true });
  for (const { edition, post, present, capacity } of [
    { edition: 'Gold', post: 5, present: 4, capacity: 6 },
    { edition: 'RttR', post: 22, present: 1, capacity: 3 },
  ] as const) {
    it(`adds a ${edition} recruit only on confirmation and keeps focus when full`, async ({
      editor,
      page,
    }) => {
      if (edition === 'Gold') await editor.load('TRANS900.DAT', goldMilitaryFixture().bytes);
      else await editor.load('Guard.sav', militaryFixture().bytes);
      await editor.control('mode-military').click();
      await editor.control(`post-${post}`).click();
      const total = editor.control('post-total');
      const original = `${present} / ${capacity}`;
      await expect(total).toHaveText(original);
      await browseRecruits(editor, present - 1);
      await expect(total).toHaveText(original);
      const add = editor.control('post-add');
      await add.selectOption('4');
      await add.press('Tab');
      await expect(editor.control('post-add-confirm')).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(total).toHaveText(`${present + 1} / ${capacity}`);
      await expect(add).toBeFocused();
      await editor.editSoldier('post-add', '0');
      await expect(total).toHaveText(`${capacity} / ${capacity}`);
      await expect(add).toHaveCount(0);
      await expect(editor.control('post-rank-0')).toBeFocused();

      await editor.control('post-rank-undo').click();
      await expect(add).toBeFocused();
      await editor.control('undo').click();
      await expect(total).toHaveText(original);
      await expect(editor.control('undo')).toBeDisabled();
    });
  }

  it('holds a soldier in place while browsing ranks in the example watchtower', async ({
    editor,
    page,
  }) => {
    await editor.control('demo').click();
    await editor.control('mode-military').click();
    await editor.control('post-13').click();
    const counts = editor.control('post-ranks').locator('b');
    const before = ['1', '1', '2', '0', '0'];
    const first = editor.control('post-rank-0');
    await first.focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(first).toBeFocused();
    await expect(editor.control('post-rank-1')).toHaveValue('1');
    await expect(counts).toHaveText(before);
    await expect(editor.control('undo')).toBeDisabled();
    await first.selectOption('4');
    await first.press('Tab');
    const confirm = editor.control('post-rank-confirm');
    const transition = 'Previous rank: Privates. New rank: Generals.';
    await expect(confirm).toBeFocused();
    await expect(confirm).toHaveAccessibleDescription(transition);
    await page.keyboard.press('Enter');
    await expect(counts).toHaveText(['0', '1', '2', '0', '1']);
    await expect(editor.control('post-rank-3')).toBeFocused();
    const status = editor
      .control('post-details')
      .getByRole('status')
      .filter({ has: editor.control('post-rank-undo') });
    const feedback = await status.ariaSnapshot();
    expect(feedback).toContain(transition);
    expect(feedback).not.toContain('→');
    await editor.control('post-rank-undo').click();
    await expect(counts).toHaveText(before);
    await expect(first).toBeFocused();
    await expect(editor.control('undo')).toBeDisabled();
  });
});
