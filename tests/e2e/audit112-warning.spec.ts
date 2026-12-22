import { expect } from '@playwright/test';
import { createDenseSave } from '../fixtures/createDenseSave';
import { expectPageToFit, expectUnobscured } from './support/layout';
import { it } from './support/scenarios';
import type { EditorPage } from './support/EditorPage';

it.use({ localFile: true });
// Each case edits nine buildings on an eight-player, 200-pin map. Bound the
// complete workflow separately from the standard five-second UI assertions.
it.setTimeout(60_000);

/**
 * Make the only large increase belong to the last player. No single warehouse
 * crosses the building threshold. Other owners make the list long enough to scroll.
 * @param editor - The offline editor page before opening a file.
 * @returns A promise resolved with the last affected warehouse selected.
 */
async function prepareLastPlayerWarning(editor: EditorPage): Promise<void> {
  await editor.load('TRANS900.DAT', createDenseSave());
  for (let owner = 0; owner < 7; owner++) {
    await editor.control('player').selectOption(String(owner));
    await editor.enter('generals', 1);
  }
  await editor.control('player').selectOption('7');
  for (const id of ['15', '23']) {
    await editor.control('building').selectOption(id);
    await editor.enter('generals', 600);
  }
}

/**
 * Removing the second increase should clear both indicators in one render.
 * @param editor - The same review, with or without a download receipt.
 * @returns A promise resolved once the remaining increase is below the limit.
 */
async function undoLastIncrease(editor: EditorPage): Promise<void> {
  const signal = editor.control('army-growth-indicator');
  await editor.control('undo').click();
  await expect(editor.control('army-change-7')).toHaveText('+600');
  await expect(signal).toBeHidden();
  await expect(editor.control('download-advisory')).toHaveCount(0);
  await expect(editor.control('save')).toHaveAccessibleDescription('');
}

for (const [width, height] of [
  [1280, 744],
  [360, 640],
] as const) {
  it(`keeps an army warning outside the scrolling review at ${width} pixels`, async ({
    editor,
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await prepareLastPlayerWarning(editor);
    const signal = editor.control('army-growth-indicator');
    const details = editor.control('army-growth-warning-7');
    await expect(editor.control('army-change-7')).toHaveText('+1,200');
    await expect(editor.control('large')).toBeHidden();
    await editor.control('agree').check();
    await expect(editor.control('save')).toBeEnabled();

    for (const [lang, text] of [
      ['en', 'Army growth > 1,000'],
      ['cs', 'Nárůst armády > 1 000'],
    ] as const) {
      await editor.control(`lang-${lang}`).click();
      await page.locator('a[href="#review"]').click();
      await expect(signal).toHaveText(text);
      await expect(editor.control('save')).toHaveAccessibleDescription(text);
      await expectPageToFit(page);
      for (const end of ['top', 'bottom'] as const) {
        await editor.control('changes').evaluate((list, position) => {
          list.scrollTop = position === 'top' ? 0 : list.scrollHeight;
        }, end);
        if (end === 'top') await expect(details).not.toBeInViewport();
        await expect(signal).toBeInViewport({ ratio: 0.99 });
        await expectUnobscured(signal);
      }
      // Scrolling the page itself can hide the entire heading, including its
      // warning. Keep the warning at the point of download in either layout.
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const badge = editor.control('download-advisory');
      await expect(badge).toHaveText(text);
      await expectUnobscured(badge);
      await expectUnobscured(editor.control('save'));
      await expect(editor.control('save')).toHaveAccessibleName(
        lang === 'cs' ? 'Stáhnout' : 'Download',
      );
    }
    await undoLastIncrease(editor);
  });
}

// Verify the receipt independently of language changes and list navigation.
// A real download and the resize from desktop to laptop are part of this case.
for (const width of [1152, 941]) {
  it(`keeps the army advisory and download receipt separated at ${width} CSS pixels`, async ({
    editor,
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 744 });
    await prepareLastPlayerWarning(editor);
    await page.setViewportSize({ width, height: 744 });
    const download = await editor.requestDownload();
    expect(await download.failure()).toBeNull();
    const receipt = editor.control('confirm-saved');
    const signal = editor.control('army-growth-indicator');
    const retry = editor.control('save');
    await expect(receipt).toBeVisible();
    await page.locator('a[href="#review"]').click();
    await page.locator('#review').evaluate((panel) => {
      panel.scrollTop = panel.scrollHeight;
    });
    await expectUnobscured(signal);
    await expectUnobscured(receipt);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expectUnobscured(editor.control('download-advisory'));
    await expectUnobscured(retry);
    await expectUnobscured(receipt);
    // Sampling the badge alone can miss an overlap if it paints above the message.
    const gap = await retry.evaluate((button) => {
      const message = document.querySelector('[data-testid="prepared"]');
      if (!message) throw new Error('Missing download receipt');
      return message.getBoundingClientRect().top - button.getBoundingClientRect().bottom;
    });
    expect(gap, 'The retry button must end before the receipt text starts').toBeGreaterThanOrEqual(
      0,
    );
    await undoLastIncrease(editor);
  });
}
