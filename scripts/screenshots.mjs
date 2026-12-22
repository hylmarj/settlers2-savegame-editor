import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Capture the demonstration only. English doubles as the README illustration.
 * The other guides use JPEG to keep the repository and web downloads small.
 * @param {import('playwright').Page} page Packaged editor opened from disk.
 * @param {string} language Code from the language picker.
 * @param {'editor'|'welcome'} screen Name of the illustrated step.
 * @returns {Promise<void>} Resolves when the screenshot is written.
 */
async function capture(page, language, screen) {
  await page.evaluate(() => Promise.all(Array.from(document.images, (image) => image.decode())));
  await page.evaluate(() => scrollTo(0, 0));
  const path = 'docs/images/' + screen;
  if (language === 'en') await page.screenshot({ path: path + '.png', fullPage: true });
  else await page.screenshot({ path: `${path}-${language}.jpg`, quality: 90, fullPage: true });
}

// Build once before capturing and again afterwards to refresh dist/site.
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 940 },
    reducedMotion: 'reduce',
  });
  await page.goto(pathToFileURL(resolve('dist/Settlers-II-Gold-editor.html')).href);
  await page.evaluate(() => document.fonts.ready);
  const picker = page.getByTestId('language');
  const codes = await picker
    .locator('option')
    .evaluateAll((options) => options.map((option) => option.value));
  for (const language of codes) {
    await picker.selectOption(language);
    await page.locator(`main[lang="${language}"]`).waitFor();
    await capture(page, language, 'welcome');
  }
  await picker.selectOption('en');
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.screenshot({ path: 'docs/images/preview.png' });
  await page.setViewportSize({ width: 1280, height: 940 });
  await page.getByTestId('demo').click();
  await page.getByTestId('item-boards').fill('240');
  await page.getByTestId('item-generals').fill('12');
  await page.getByTestId('item-generals').blur();
  for (const language of codes) {
    await picker.selectOption(language);
    await page.locator(`main[lang="${language}"]`).waitFor();
    await capture(page, language, 'editor');
  }
} finally {
  await browser.close();
}
