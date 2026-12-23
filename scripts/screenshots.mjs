import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { languages } from '../src/i18n/Language.ts';
import { illustration } from '../src/i18n/publication.ts';
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Capture the demonstration only. English doubles as the README illustration.
 * Verify visible labels before associating the image digest with a language.
 * The publication test compares the served bytes against this record, so even
 * replacing an image without changing its filename will fail the test.
 * @param {import('playwright').Page} page Packaged editor opened from disk.
 * @param {string} language Code from the language picker.
 * @param {'editor'|'welcome'} screen Name of the illustrated step.
 * @returns {Promise<string>} SHA-256 digest of the bytes committed with the guide.
 */
async function capture(page, language, screen) {
  const t = (await import(`../src/i18n/${language}.ts`))[language];
  assert.equal(await page.locator('html').getAttribute('lang'), language);
  assert.equal(await page.getByTestId('language').inputValue(), language);
  const label =
    screen === 'welcome' ? page.getByTestId('demo') : page.locator('label[for="boards"]');
  await label.waitFor({ state: 'visible' });
  assert.equal((await label.innerText()).trim(), screen === 'welcome' ? t.example : t.items.boards);
  await page.evaluate(() => Promise.all(Array.from(document.images, (image) => image.decode())));
  await page.evaluate(() => scrollTo(0, 0));
  const path = 'docs/images/' + illustration(language, screen);
  const image = await page.screenshot({
    path,
    fullPage: true,
    ...(language === 'en' ? {} : { quality: 90 }),
  });
  return createHash('sha256').update(image).digest('hex');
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
  const captures = {};
  assert.deepEqual(
    await picker.locator('option').evaluateAll((options) => options.map((option) => option.value)),
    languages,
  );
  for (const language of languages) {
    await picker.selectOption(language);
    await page.locator(`main[lang="${language}"]`).waitFor();
    captures[language] = { welcome: await capture(page, language, 'welcome') };
  }
  await picker.selectOption('en');
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.screenshot({ path: 'docs/images/preview.png' });
  await page.setViewportSize({ width: 1280, height: 940 });
  await page.getByTestId('demo').click();
  await page.getByTestId('item-boards').fill('240');
  await page.getByTestId('item-generals').fill('12');
  await page.getByTestId('item-generals').blur();
  for (const language of languages) {
    await picker.selectOption(language);
    await page.locator(`main[lang="${language}"]`).waitFor();
    captures[language].editor = await capture(page, language, 'editor');
  }
  await writeFile('docs/images/captures.json', JSON.stringify(captures, null, 2) + '\n');
} finally {
  await browser.close();
}
