import { readFile } from 'node:fs/promises';
import { expect } from '@playwright/test';
import { languages } from '../../src/i18n/Language';
import { createSave, fixtureLayout } from '../fixtures/createSave';
import { rttrFixture } from '../fixtures/rttr';
import type { EditorPage } from './support/EditorPage';
import { expectOptionsToFit, expectPageToFit } from './support/layout';
import { it } from './support/scenarios';

/**
 * Open the stock finder with the original inventory and no filters.
 * @param editor - Isolated offline page for this scenario.
 * @param edition - Fixture format to load through the regular file picker.
 * @returns A promise that resolves after switching to the finder.
 */
async function openFinder(editor: EditorPage, edition: 'Gold' | 'RttR'): Promise<void> {
  if (edition === 'Gold') await editor.load();
  else await editor.load('Island.sav', rttrFixture({ packed: true, version: 15 }).bytes);
  await editor.control('mode-find').click();
}

it.describe('Offline stock finder @finder', () => {
  it.use({ localFile: true });
  for (const [edition, id, original, emptyId] of [
    ['Gold', 0, '22', 4],
    ['RttR', 3, '20', 3],
  ] as const) {
    it(`replaces the restored ${edition} quantity when typing after Escape`, async ({
      editor,
      page,
    }) => {
      await openFinder(editor, edition);
      if (edition === 'RttR') await editor.control('finder-scope').selectOption('harbor');
      const field = editor.control(`finder-quantity-${id}`);
      await editor.control('finder-search').press('Enter');
      await expect(field).toBeFocused();
      await page.keyboard.type('200');
      await expect(field).toHaveValue('200');
      await field.press('Escape');
      await expect(field).toHaveValue(original);
      // fill() would replace the entire value even if the caret were at the end.
      await page.keyboard.type('12');
      await expect(field).toHaveValue('12');

      // Reopen the real download in the building view to catch a stale model
      // value even when the edited input displays the intended quantity.
      const copy = await editor.requestDownload();
      const bytes = await readFile(await copy.path());
      await editor.confirmCopy();
      await editor.load(copy.suggestedFilename(), bytes);
      await editor.selectMarker(id);
      await expect(editor.quantity('boards')).toHaveValue('12');
    });

    it(`returns focus to search when Escape hides the last edited ${edition} zero`, async ({
      editor,
      page,
    }) => {
      await openFinder(editor, edition);
      const search = editor.control('finder-search');
      await search.fill('coins');
      const field = editor.control(`finder-quantity-${emptyId}`);
      await expect(field).toHaveValue('0');
      await field.fill('11');
      const hide = editor.control('finder-hide');
      await hide.check();
      await field.press('Escape');
      await expect(field).toHaveCount(0);
      await expect(hide).toBeChecked();
      await expect(search).toBeFocused();
      await expect(search).toHaveValue('coins');
      // Type without targeting a locator. A detached row would send these keys to the body.
      await page.keyboard.type('boards');
      await expect(search).toHaveValue('boards');
      await expect(editor.control('finder-item')).toHaveValue('boards');
      await search.fill('coins');
      await hide.uncheck();
      await expect(field).toHaveValue('0');
    });
  }

  it('keeps the zero filter when a search has no matches', async ({ loaded: editor }) => {
    await editor.control('mode-find').click();
    await editor.control('finder-hide').check();
    const search = editor.control('finder-search');
    await search.fill('zzzz');
    await expect(editor.control('finder-item')).toBeDisabled();
    await search.fill('boards');
    await expect(editor.control('finder-hide')).toBeChecked();
    await expect(editor.control('finder-row-0')).toBeVisible();
    await expect(editor.control('finder-row-4')).toHaveCount(0);
  });

  it('edits two Gold inventories, restores a filtered subset and exports only the intended bytes', async ({
    loaded: editor,
  }) => {
    await editor.control('mode-find').click();
    await editor.control('finder-add-0-1').click();
    await editor.control('finder-add-3-10').click();
    await editor.control('finder-add-4-100').click();
    await editor.control('finder-scope').selectOption('warehouse');
    await editor.control('finder-restore').click();
    await expect(editor.control('finder-total')).toHaveText('17');
    await editor.control('undo').click();
    await expect(editor.control('finder-total')).toHaveText('127');
    await editor.control('finder-quantity-4').press('Escape');
    await editor.control('finder-hide').check();
    await expect(editor.control('finder-row-4')).toHaveCount(0);
    await editor.control('finder-player').selectOption('1');
    await expect(editor.control('finder-total')).toHaveText('56');
    await editor.expectScope(2, 2, 1);
    const target = Buffer.from(createSave());
    target.writeUInt16LE(23, fixtureLayout.inventories + 2);
    target.writeUInt16LE(27, fixtureLayout.inventories + 3 * 141 + 2);
    const result = await editor.download(target);
    await editor.load('TRANS901.DAT', result);
    await expect(editor.quantity('boards')).toHaveValue('23');
    await editor.selectMarker(3);
    await expect(editor.quantity('boards')).toHaveValue('27');
  });

  it('retains the RttR harbor reservation and updates only its owner in a compressed copy', async ({
    editor,
  }) => {
    const fixture = rttrFixture({ packed: true, version: 15 });
    await editor.load('Island.sav', fixture.bytes);
    await editor.control('mode-find').click();
    await editor.control('finder-scope').selectOption('harbor');
    await editor.control('finder-add-3-100').click();
    await expect(editor.control('finder-row-3')).toContainText('Available 118');
    const target = Buffer.from(fixture.raw);
    const stock = fixture.locations[3]! + 23 * 9;
    target.writeUInt32BE(120, stock);
    target.writeUInt32BE(118, stock + 4);
    target.writeUInt32BE(300, fixture.totals[0]! + 23 * 4);
    const result = await editor.download(fixture.encode(target), 'Island-edited.sav');
    await editor.load('Reload.sav', result);
    await editor.selectMarker(3);
    await expect(editor.quantity('boards')).toHaveValue('120');
  });
  it('keeps focus and invalid text tied to the same Gold building after changing players', async ({
    loaded: editor,
  }) => {
    await editor.language('cs');
    await editor.control('mode-find').click();
    const search = editor.control('finder-search');
    await search.fill('drevo');
    await expect(editor.control('finder-item')).toHaveValue('logs');
    await search.fill('prken');
    await search.press('Enter');
    await expect(editor.control('finder-quantity-0')).toBeFocused();
    await editor.control('finder-quantity-3').fill('30001');
    await expect(editor.control('finder-add-3-1')).toBeDisabled();
    await editor.control('finder-player').selectOption('1');
    await expect(editor.control('save')).toBeDisabled();
    await editor.control('first-invalid').click();
    await expect(editor.quantity('boards')).toBeFocused();
    await expect(editor.quantity('boards')).toHaveValue('30001');
    await expect(editor.control('building')).toHaveValue('3');
  });
  it('keeps the active item visible across all eight languages at 320 pixels', async ({
    loaded: editor,
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 710 });
    await editor.control('mode-find').click();
    await editor.control('finder-search').fill('osly');
    for (const language of languages) {
      await editor.language(language);
      await expect(editor.control('finder-item')).toHaveValue('packDonkeys');
      await expectPageToFit(page);
      await expectOptionsToFit(page, 'finder-player', 'finder-scope', 'finder-item');
    }
  });
  it('excludes disabled production chains from search and opens the right inventory field', async ({
    editor,
  }) => {
    await editor.load('Classic.sav', rttrFixture({ version: 9 }).bytes);
    await editor.control('mode-find').click();
    const search = editor.control('finder-search');
    await search.fill('armour');
    await expect(editor.control('finder-item')).toBeDisabled();
    await search.fill('stavitelu');
    await expect(editor.control('finder-item')).toHaveValue('builders');
    await editor.control('finder-row-3').locator('button.find-link').click();
    await expect(editor.quantity('builders')).toBeFocused();
    await expect(editor.control('building')).toHaveValue('3');
  });
});
