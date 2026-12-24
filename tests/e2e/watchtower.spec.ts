import { expect } from '@playwright/test';
import { goldWatchtowerFixture } from '../fixtures/goldMilitary';
import type { EditorPage } from './support/EditorPage';
import { it } from './support/scenarios';

/**
 * Open the same watchtower from either the original or the exported bytes.
 * Capacity checks run before and after the edit, including on the reopened file.
 * @param editor - Isolated offline editor.
 * @param bytes - Gold save containing a watchtower in structure slot five.
 * @param claimed - Expect two claimed places and a dispatched coin.
 * @returns A promise resolved once the tower shows the correct working limits.
 */
async function openTower(editor: EditorPage, bytes: Uint8Array, claimed: boolean) {
  await editor.load('TRANS900.DAT', bytes);
  await editor.control('mode-military').click();
  await editor.control('post-5').click();
  await expect(editor.control('post-total')).toContainText('/ 6');
  await expect(editor.control('coin-total')).toContainText('/ 4');
  await expect(editor.control('ordered-coins')).toHaveText(claimed ? '1' : '0');
  if (claimed) {
    await expect(editor.control('post-troop-limit')).toContainText('4 / 6');
    await expect(editor.control('post-coin-limit')).toContainText('3 / 4');
  } else {
    await expect(editor.control('post-troop-limit')).toBeHidden();
    await expect(editor.control('post-coin-limit')).toBeHidden();
  }
}

it.describe('Offline Gold watchtowers @military', () => {
  it.use({ localFile: true });
  for (const { claimed, soldiers, coins } of [
    { claimed: true, soldiers: 4, coins: 3 },
    { claimed: false, soldiers: 6, coins: 4 },
  ]) {
    it(`saves and reopens a tower with room for ${soldiers} residents and ${coins} coins`, async ({
      editor,
    }) => {
      const { bytes, expected } = goldWatchtowerFixture(claimed);
      await openTower(editor, bytes, claimed);
      await expect(editor.control('post-total')).toHaveText('4 / 6');
      if (claimed) {
        await expect(editor.control('post-add')).toHaveCount(0);
        await editor.control('post-delivery').uncheck();
        await expect(editor.control('ordered-coins')).toHaveText('1');
        await expect(editor.control('post-coin-limit')).toContainText('3 / 4');
      }
      const options = editor.control('post-coins').locator('option');
      await expect(options).toHaveText(Array.from({ length: coins + 1 }, (_, n) => String(n)));
      await editor.control('post-coins').selectOption(String(coins));
      await editor.control('post-rank-0').selectOption('0');
      for (let present = 4; present < soldiers; present++)
        await editor.control('post-add').selectOption('4');
      await expect(editor.control('post-add')).toHaveCount(0);
      await expect(editor.control('post-total')).toHaveText(`${soldiers} / 6`);

      const copy = await editor.download(expected);
      await openTower(editor, copy, claimed);
      await expect(editor.control('post-total')).toHaveText(`${soldiers} / 6`);
      await expect(editor.control('coin-total')).toHaveText(`${coins} / 4`);
      await expect(editor.control('post-add')).toHaveCount(0);
      await expect(editor.control('post-rank-0')).toHaveValue('0');
      await expect(editor.control('post-delivery')).not.toBeChecked();
    });
  }
});
