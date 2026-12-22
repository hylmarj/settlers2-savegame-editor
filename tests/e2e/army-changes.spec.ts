import { expect } from '@playwright/test';
import { createDenseSave } from '../fixtures/createDenseSave';
import { expectPageToFit } from './support/layout';
import { it } from './support/scenarios';

it.use({ localFile: true });

it('warns about soldiers added across warehouses without counting another player', async ({
  editor,
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await editor.load('TRANS900.DAT', createDenseSave());
  const growth = editor.control('army-change-0');
  const warning = editor.control('army-growth-warning-0');

  // Storage IDs 8 and 16 are warehouses of the first player. Both start with zero generals.
  await editor.control('building').selectOption('8');
  await editor.enter('generals', 600);
  await editor.control('building').selectOption('16');
  await editor.enter('generals', 400);
  await expect(growth).toHaveText('+1,000');
  await expect(warning).toBeHidden();
  await editor.enter('generals', 600);
  await expect(editor.control('large')).toBeHidden();
  await expect(growth).toHaveText('+1,200');
  await expect(warning).toContainText('1,000');

  await editor.control('player').selectOption('1');
  await editor.enter('generals', 30);
  await editor.control('lang-cs').click();
  await expect(editor.control('army-change-1')).toHaveText('+30');
  await expect(editor.control('army-growth-warning-1')).toBeHidden();
  await expect(growth).toHaveText('+1 200');
  await expect(warning).toContainText('Přírůstek nad 1 000');
  await expectPageToFit(page);
  await editor.control('undo').click();
  await expect(editor.control('army-change-1')).toBeHidden();
  await expect(warning).toBeVisible();
  await editor.control('undo').click();
  await expect(growth).toHaveText('+1 000');
  await expect(warning).toBeHidden();
});
