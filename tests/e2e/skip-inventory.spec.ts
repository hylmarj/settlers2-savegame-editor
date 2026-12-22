import { expect } from '@playwright/test';
import { createDenseSave } from '../fixtures/createDenseSave';
import { expectVisibleFocus } from './support/layout';
import { it } from './support/scenarios';

it.use({ localFile: true });

it('skips all 200 map pins and directory rows in one keyboard step', async ({ editor, page }) => {
  await editor.load('TRANS900.DAT', createDenseSave());
  await editor.control('player').selectOption('7');
  await editor.control('building').selectOption('199');
  const start = page.url();
  for (const [locale, name] of [
    ['en', 'Skip to inventory'],
    ['cs', 'Přejít na úpravu zásob'],
  ] as const) {
    await editor.control(`lang-${locale}`).click();
    const shortcut = page.getByRole('button', { name, exact: true });
    await expect(shortcut).toHaveCSS('pointer-events', 'none');
    await editor.control('zoom-in').press('Tab');
    await expectVisibleFocus(shortcut);
    await page.keyboard.press('Enter');
    await expectVisibleFocus(editor.quantity('privates'));
    await expect(page).toHaveURL(start);
    await expect(editor.control('building')).toHaveValue('199');
    await expect(editor.control('undo')).toBeDisabled();
  }
});
