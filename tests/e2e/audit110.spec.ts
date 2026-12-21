import { expect } from '@playwright/test';
import { prepareLargeReview } from './support/prepareLargeReview';
import { it } from './support/scenarios';
import { editedSave } from './support/inputFiles';
import type { EditorPage } from './support/EditorPage';

it.use({ localFile: true });

/**
 * Measure the actual pin against the map, independent of page scrolling.
 * @param editor - A loaded editor with Harbor 1 selected at maximum zoom.
 * @returns A promise resolved when the entire marker fits in the map.
 */
async function expectHarborInFrame(editor: EditorPage): Promise<void> {
  await expect
    .poll(async () => {
      const pin = await editor.control('marker-5').boundingBox();
      const map = await editor.control('map-viewport').boundingBox();
      if (!pin || !map) return Number.POSITIVE_INFINITY;
      return Math.max(
        map.x - pin.x,
        map.y - pin.y,
        pin.x + pin.width - map.x - map.width,
        pin.y + pin.height - map.y - map.height,
      );
    })
    .toBeLessThanOrEqual(1);
}

for (const locale of ['en', 'cs'] as const) {
  it(`reports a successful addition even when a second one would overflow in ${locale}`, async ({
    loaded,
  }) => {
    await loaded.control(`lang-${locale}`).click();
    await loaded.batch('building', 'add', 15000);
    await loaded.expectScope(3, 1, 1);
    // Verify the exact bytes before asserting the message. An empty error area alone is insufficient.
    await loaded.verifyCopy(
      editedSave([0, 'logs', 15012], [0, 'boards', 15022], [0, 'stones', 15034]),
      'TRANS900.DAT',
    );
    await expect(loaded.control('bulk-error')).toBeHidden();
    await expect(loaded.control('amount')).toHaveValue('');
    const format = new Intl.NumberFormat(locale);
    await expect(loaded.control('bulk-result')).toContainText(format.format(45000));
    await expect(loaded.control('bulk-preview')).toContainText('68 → ' + format.format(45068));
    await loaded.control('undo').click();
    await expect(loaded.control('bulk-result')).toBeHidden();
    await loaded.expectScope(0, 0, 0);
    await expect(loaded.control('save')).toBeDisabled();
  });

  it(`announces the invalid state of a collapsed review group in ${locale}`, async ({ loaded }) => {
    await loaded.control(`lang-${locale}`).click();
    await loaded.enter('boards', '');
    const toggle = loaded.control('edits-0');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    const warning = locale === 'en' ? /Fix/ : /Opravit/;
    await expect(toggle).toContainText(warning);
    await expect(toggle).toHaveAccessibleName(warning);
  });
}

for (const action of ['switching to landscape', 'resizing only the panels']) {
  it(`keeps the active harbor visible when ${action} without panning`, async ({ loaded, page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await loaded.control('player').selectOption('1');
    await loaded.control('building').selectOption('5');
    for (let step = 0; step < 3; step++) await loaded.control('zoom-in').click();
    await expectHarborInFrame(loaded);
    await loaded.expectRowInDirectory(5);

    if (action === 'switching to landscape') {
      await page.setViewportSize({ width: 640, height: 360 });
    } else {
      // A narrower panel can hide the pin without any window resize event.
      await page.addStyleTag({
        content: '.s2-map-scroll { width: 210px } .directory { max-height: 130px }',
      });
      await expect(loaded.control('map-viewport')).toHaveCSS('width', '210px');
    }
    await expect(loaded.control('building')).toHaveValue('5');
    await expectHarborInFrame(loaded);
    await loaded.expectRowInDirectory(5);
  });
}

it('reads four-digit scope counters in both languages', async ({ editor, page }) => {
  // The first 33 consecutive slots span all eight owners and 1,023 goods.
  await prepareLargeReview(editor, 33);
  for (const locale of ['en', 'cs'] as const) {
    await editor.control(`lang-${locale}`).click();
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await editor.expectScope(1023, 33, 8);
  }
});

for (const height of [744, 768]) {
  it(`shows the complete receipt button on a laptop screen at ${height}px height`, async ({
    loaded,
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height });
    await loaded.control('player').selectOption('1');
    await loaded.control('lang-cs').click();
    await loaded.batch('all', 'set', 3333);
    await loaded.control('agree').check();
    await page.locator('a[href="#review"]').click();
    const download = await loaded.requestDownload();
    expect(await download.failure()).toBeNull();
    const button = loaded.control('confirm-saved');
    await expect(button).toBeVisible();
    // A click would scroll the target into view and conceal the layout defect.
    const clipped = await button.evaluate((element) => {
      const panel = element.closest('aside')!.getBoundingClientRect();
      const rect = element.getBoundingClientRect();
      return Math.max(
        rect.bottom - panel.bottom,
        panel.top - rect.top,
        rect.bottom - window.innerHeight,
        -rect.top,
      );
    });
    expect(clipped).toBeLessThanOrEqual(1);
  });
}
