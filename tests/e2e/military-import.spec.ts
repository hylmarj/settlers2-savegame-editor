import { expect } from '@playwright/test';
import { createSave } from '../fixtures/createSave';
import { goldMilitaryImportFixture } from '../fixtures/goldMilitary';
import { expectPageToFit } from './support/layout';
import { it } from './support/scenarios';

it.describe('Offline Gold military import @military', () => {
  it.use({ localFile: true, viewport: { width: 320, height: 800 } });

  it('reports an empty map only after verifying the table', async ({ editor }) => {
    await editor.load('TRANS900.DAT', createSave());
    await editor.control('mode-military').click();
    await expect(editor.control('post-results')).toHaveText('0 / 0');
    await expect(editor.control('post-empty')).toHaveText('No military buildings in this save.');
    await expect(editor.control('post-diagnostic')).toHaveCount(0);
  });

  for (const [fault, description] of [
    ['count', 'the occupied count disagrees with the table'],
    ['all', 'every post has an impossible capacity'],
  ] as const) {
    it(`keeps storage usable without reporting zero posts when ${description}`, async ({
      editor,
    }) => {
      await editor.load('TRANS900.DAT', goldMilitaryImportFixture(fault));
      await editor.control('mode-military').click();
      const notice = editor.control('post-diagnostic');
      await expect(notice).toHaveText(
        'Military buildings could not be loaded safely from this save.',
      );
      await editor.language('cs');
      await expect(notice).toHaveText(
        'Vojenské budovy se z této pozice nepodařilo bezpečně načíst.',
      );
      for (const id of ['post-results', 'post-empty', 'post-type', 'post-details'] as const)
        await expect(editor.control(id)).toHaveCount(0);
      await expectPageToFit(editor.page);
      await editor.control('mode-storage').click();
      await expect(editor.quantity('boards')).toBeEditable();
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
    await expectPageToFit(editor.page);
    await editor.control('clear-posts').click();
    await expect(editor.control('post-5')).toBeVisible();
    await expect(editor.control('post-empty')).toHaveCount(0);
    await expect(notice).toBeVisible();
  });
});
