import { expect } from '@playwright/test';
import type { Language } from '../../src/i18n/Language';
import { dictionaries } from '../../src/i18n/locale';
import type { EditorPage } from './support/EditorPage';
import { createSave } from '../fixtures/createSave';
import { goldMilitaryImportFixture } from '../fixtures/goldMilitary';
import { expectPageToFit } from './support/layout';
import { it } from './support/scenarios';

/**
 * Check the workspace separately from the help dialog, which still explains
 * how to select a map and filter its posts. Explicitly try a desktop width
 * because a spare column is invisible in the single-column mobile layout.
 * @param editor - Open military map with no selected post.
 * @param language - Active catalog for the text that belongs in Help only.
 * @returns A promise resolved after the narrow and wide layouts are checked.
 */
async function expectEmptyWorkspace(editor: EditorPage, language: Language) {
  await expect(editor.control('editor')).not.toContainText(dictionaries[language].posts.help);
  await expect(editor.control('post-details')).toHaveCount(0);
  await expectPageToFit(editor.page);
  await editor.page.setViewportSize({ width: 1280, height: 800 });
  const review = editor.page.locator('#review');
  await expect(review).toBeVisible();
  await expect
    .poll(() =>
      review.evaluate((panel) =>
        Math.abs(panel.parentElement!.clientWidth - panel.getBoundingClientRect().width),
      ),
    )
    .toBeLessThanOrEqual(1);
  await expectPageToFit(editor.page);
}

it.describe('Offline Gold military import @military', () => {
  it.use({ localFile: true, viewport: { width: 320, height: 800 } });

  it('reports an empty map only after verifying the table', async ({ editor }) => {
    await editor.load('TRANS900.DAT', createSave());
    await editor.control('mode-military').click();
    await expect(editor.control('post-results')).toHaveText('0 / 0');
    await expect(editor.control('post-empty')).toHaveText('No military buildings in this save.');
    await expect(editor.control('post-diagnostic')).toHaveCount(0);
    await expectEmptyWorkspace(editor, 'en');
  });

  for (const [fault, description] of [
    ['count', 'the occupied count disagrees with the table'],
    ['all', 'every post has an impossible capacity'],
  ] as const) {
    it(`keeps storage usable without reporting zero posts when ${description}`, async ({
      editor,
    }) => {
      await editor.load('TRANS900.DAT', goldMilitaryImportFixture(fault));
      await editor.enter('boards', 300);
      await editor.control('mode-military').click();
      const notice = editor.control('post-diagnostic');
      await expect(notice).toHaveText(
        'Military buildings could not be loaded safely from this save.',
      );
      await editor.language('cs');
      await expect(notice).toHaveText(
        'Vojenské budovy se z této pozice nepodařilo bezpečně načíst.',
      );
      for (const id of ['post-results', 'post-empty', 'post-type'] as const)
        await expect(editor.control(id)).toHaveCount(0);
      await expectEmptyWorkspace(editor, 'cs');
      await editor.expectScope(1, 1, 1);
      await editor.control('mode-storage').click();
      await expect(editor.quantity('boards')).toBeEditable();
      await expect(editor.quantity('boards')).toHaveValue('300');
    });
  }

  it('keeps the partial import warning visible when filters hide every verified post', async ({
    editor,
  }) => {
    await editor.load('TRANS900.DAT', goldMilitaryImportFixture('capacity'));
    await editor.control('mode-military').click();
    await editor.language('cs');
    const notice = editor.control('post-diagnostic');
    await expect(notice).toHaveText(
      'Některé vojenské budovy se nepodařilo ověřit. Na mapě vidíš jen ověřené budovy.',
    );
    await expect(editor.control('post-results')).toHaveText('3 / 3');
    await expect(editor.control('post-4')).toHaveCount(0);
    await editor.control('post-type').selectOption('barracks');
    await expect(editor.control('post-results')).toHaveText('0 / 3');
    await expect(editor.control('post-empty')).toHaveText('Filtrům neodpovídá žádná budova.');
    await expect(notice).toBeVisible();
    await expectEmptyWorkspace(editor, 'cs');
    await editor.control('clear-posts').click();
    await expect(editor.control('post-5')).toBeVisible();
    await expect(editor.control('post-details')).toBeVisible();
    await expect(editor.control('post-empty')).toHaveCount(0);
    await expect(notice).toBeVisible();
  });
});
