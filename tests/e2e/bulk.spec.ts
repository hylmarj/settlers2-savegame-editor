import { expect } from '@playwright/test';
import { en } from '../../src/i18n/en';
import { cs } from '../../src/i18n/cs';
import { it } from './support/scenarios';
import { expectOptionToFit, expectPageToFit, expectVisibleFocus } from './support/layout';

it.use({ localFile: true });

it.describe('Bulk editing', () => {
  for (const [problem, rejected] of [
    ['invalid', ''],
    ['overflow', '30000'],
  ] as const) {
    it(`clears the ${problem} warning after repairing stock without changing the bulk form`, async ({
      loaded,
    }) => {
      await loaded.enter('logs', rejected);
      await loaded.batch('all', 'add', 1);
      const error = loaded.control('bulk-error');
      await expect(error).toContainText(en.bulkErrors[problem]);
      await expect(loaded.quantity('boards')).toHaveValue('22');
      await loaded.page.setViewportSize({ width: 768, height: 1024 });
      await loaded.control('lang-cs').click();
      await expect(error).toContainText(cs.bulkErrors[problem]);

      // Revisit the rejected operand with Apply at the top of the usable viewport.
      const apply = loaded.control('apply');
      await apply.evaluate((button) => button.scrollIntoView({ block: 'start' }));
      await apply.press('Shift+Tab');
      await expectVisibleFocus(loaded.control('amount'));
      await loaded.enter('logs', 17);
      await expect(loaded.control('invalid')).toBeHidden();
      await expect(error).toBeHidden();
      await expect(loaded.control('amount')).toHaveValue('1');
      await expect(loaded.control('operation')).toHaveValue('add');
      await expect(loaded.control('scope')).toHaveValue('all');
      await expect(loaded.control('bulk-preview')).toContainText('Všechno zboží');
      await loaded.control('apply').click();
      await expect(loaded.quantity('logs')).toHaveValue('18');
      await expect(loaded.quantity('boards')).toHaveValue('23');
    });
  }

  // Warehouse 1 has 4 soldiers, 32 goods and no equipment. The three
  // projections exercise different group sizes and both update modes.
  for (const [width, scope, size, mode, amount, before, after, item, result] of [
    [320, 'army', 5, 'add', 10, 4, 54, 'generals', '11'],
    [320, 'all', 31, 'set', 1000, 32, 31000, 'boards', '1000'],
    [390, 'equipment', 3, 'add', 425, 0, 1275, 'boats', '425'],
  ] as const) {
    it(`previews the complete ${scope} target and totals at ${width} CSS pixels before applying`, async ({
      loaded,
      hasTouch,
    }) => {
      await loaded.page.setViewportSize({ width, height: 850 });
      await loaded.selectMarker(3);
      await loaded.planBatch(scope, mode, amount);
      const target = loaded.control('bulk-target');
      const preview = loaded.control('bulk-preview');
      for (const [language, catalog, description] of [
        ['en', en, 'Player 1 · You · Warehouse 1 (31, 25)'],
        ['cs', cs, 'Hráč 1 · Ty · Sklad 1 (31, 25)'],
      ] as const) {
        await loaded.control(`lang-${language}`).click();
        await expect(target).toBeVisible();
        await expect(target).toContainText(description);
        await expect(preview).toBeVisible();
        await expect(preview).toContainText(`${catalog.groups[scope]} (${size})`);
        const numbers = new Intl.NumberFormat(language);
        await expect(preview).toContainText(`${numbers.format(before)} → ${numbers.format(after)}`);
        if (mode === 'add') await expect(preview).toContainText(numbers.format(after - before));
        await expectOptionToFit(loaded.control('scope'));
        await expectPageToFit(loaded.page);
        await expect(loaded.control('undo')).toBeDisabled();
      }

      const apply = loaded.control('apply');
      if (hasTouch) await apply.tap();
      else await apply.press('Enter');
      await expect(loaded.quantity(item)).toHaveValue(result);
      await loaded.control('undo').click();
      await expect(loaded.control('undo')).toBeDisabled();
    });
  }
});
