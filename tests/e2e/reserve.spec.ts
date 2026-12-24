import { expect } from '@playwright/test';
import { reserveFixture } from '../fixtures/goldHeadquarters';
import { expectPageToFit } from './support/layout';
import { it } from './support/scenarios';

it.describe('Offline HQ stock @military', () => {
  it.use({ localFile: true });
  it('keeps 100 and 200 soldiers free across two HQs and fills each shortfall once', async ({
    editor,
    page,
  }) => {
    const { bytes, first, second, inventories } = reserveFixture();
    const expected = Buffer.from(bytes);
    expected[inventories + 114] = 100;
    expected[first + 4] = 0x11;
    expected[inventories + 282 + 108] = 200;
    expected[second + 1] = 0x33;
    await page.setViewportSize({ width: 320, height: 800 });
    await editor.load('TRANS900.DAT', bytes);
    await editor.enter('generals', 100);
    await expect(editor.control('reserve-generals')).toHaveText('Reserve 0 → 1 / 1');
    await editor.control('building').selectOption('2');
    await editor.enter('corporals', 200);
    await editor.language('cs');
    await expect(editor.control('reserve-corporals')).toHaveText('Záloha 1 → 3 / 3');
    await expect(editor.control('changes')).toContainText('Obranná záloha +2');
    await expect(editor.control('army-change-0')).toHaveText('+303');
    await expectPageToFit(page);
    const copy = await editor.download(expected);
    await editor.load('TRANS900.DAT', copy);
    await expect(editor.quantity('generals')).toHaveValue('100');
    await expect(editor.control('reserve-generals')).toHaveText('Záloha 1 / 1');
    await editor.control('building').selectOption('2');
    await expect(editor.quantity('corporals')).toHaveValue('200');
    await expect(editor.control('reserve-corporals')).toHaveText('Záloha 3 / 3');
    await editor.expectScope(0, 0, 0);
  });
});
