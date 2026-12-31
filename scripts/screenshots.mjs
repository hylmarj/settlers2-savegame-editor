import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { languages } from '../src/i18n/Language.ts';
import { illustration } from '../src/i18n/publication.ts';
import { chromium } from 'playwright';
import { runnerImport } from 'vite';
import { rttr, rttrItemOverrides } from '../src/i18n/rttr.ts';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Capture only the built-in demonstration and a synthetic RttR save.
 * English doubles as the README illustration.
 * Verify visible labels before associating the image digest with a language.
 * The publication test compares the served bytes against this record, so even
 * replacing an image without changing its filename will fail the test.
 * @param {import('playwright').Page} page Packaged editor opened from disk.
 * @param {string} language Code from the language picker.
 * @param {'editor'|'finder'|'welcome'|'rttr'|'military'} screen Name of the illustrated step.
 * @returns {Promise<string>} SHA-256 digest of the bytes committed with the guide.
 */
async function capture(page, language, screen) {
  const t = (await import(`../src/i18n/${language}.ts`))[language];
  assert.equal(await page.locator('html').getAttribute('lang'), language);
  assert.equal(await page.getByTestId('language').inputValue(), language);
  const labels = {
    welcome: page.getByTestId('demo'),
    editor: page.locator('label[for="boards"]'),
    finder: page.getByTestId('mode-find'),
    rttr: page.locator('label[for="boards"]'),
    military: page.locator('.post-heading h2'),
  };
  const label = labels[screen];
  await label.waitFor({ state: 'visible' });
  // A harbor and a DOS headquarters can use different names in one language.
  const boards =
    screen === 'rttr' ? (rttrItemOverrides[language].boards ?? t.items.boards) : t.items.boards;
  if (screen === 'military') {
    assert.ok((await label.innerText()).startsWith(t.posts.fortress));
    assert.equal(await page.getByTestId('filter-blocked').innerText(), t.posts.blocked);
    assert.equal(await page.getByTestId('post-coins').inputValue(), '3');
    assert.equal(await page.getByTestId('post-total').innerText(), '2 / 9');
  } else if (screen === 'finder') {
    assert.equal((await label.innerText()).trim(), t.finder.title);
    assert.equal(await label.getAttribute('aria-pressed'), 'true');
    assert.equal(await page.getByTestId('finder-item').inputValue(), 'boards');
    assert.equal(
      await page.getByTestId('finder-item').locator('option:checked').innerText(),
      boards,
    );
    // Keep both warehouses, including the empty one, and exclude the opponent.
    const quantities = await page
      .locator('[data-testid^="finder-quantity-"]')
      .evaluateAll((fields) => fields.map((field) => [field.dataset.testid, field.value]));
    assert.deepEqual(quantities, [
      ['finder-quantity-0', '240'],
      ['finder-quantity-3', '17'],
      ['finder-quantity-4', '0'],
    ]);
  } else assert.equal((await label.innerText()).trim(), screen === 'welcome' ? t.example : boards);
  await page.evaluate(() => Promise.all(Array.from(document.images, (image) => image.decode())));
  const clip = screen === 'rttr' ? await frameHarbor(page, language) : undefined;
  if (!clip) await page.evaluate(() => scrollTo(0, 0));
  const path = 'docs/images/' + illustration(language, screen);
  const image = await page.screenshot({
    path,
    ...(clip ? { clip } : { fullPage: true }),
    ...(language === 'en' ? {} : { quality: 90 }),
  });
  return createHash('sha256').update(image).digest('hex');
}

/**
 * Frame the goods panel below the sticky building selector. A full-height
 * portrait of every profession would make the relevant numbers hard to read.
 * @param {import('playwright').Page} page Localized save with the harbor selected.
 * @param {string} language Code for the expected stock labels.
 * @returns {Promise<{x: number, y: number, width: number, height: number}>} Viewport region from the building bar through the food section.
 */
async function frameHarbor(page, language) {
  assert.equal(await page.getByTestId('edition').textContent(), 'Return to the Roots');
  assert.equal(await page.getByTestId('building').inputValue(), '3');
  assert.equal(await page.getByTestId('item-boards').inputValue(), '25');
  const labels = rttr[language];
  assert.deepEqual(await page.locator('#original-boards .availability').allTextContents(), [
    labels.available + ' 23',
    labels.minimum + ' 2',
  ]);
  return page.evaluate(() => {
    const goods = document.getElementById('goods');
    const bar = document.querySelector('.location');
    const boards = document.getElementById('original-boards');
    scrollTo({
      top: scrollY + goods.getBoundingClientRect().top - bar.offsetHeight - 22,
      behavior: 'instant',
    });
    const row = boards.getBoundingClientRect();
    const toolbar = bar.getBoundingClientRect();
    const food = goods.querySelectorAll('.category')[1].getBoundingClientRect();
    if (row.top <= toolbar.bottom || row.bottom >= food.bottom || food.bottom > innerHeight) {
      throw new Error('The harbor example must fit below the building selector.');
    }
    const y = Math.floor(toolbar.top);
    return { x: 0, y, width: innerWidth, height: Math.ceil(food.bottom) - y };
  });
}

/**
 * Use an isolated context for each game so a draft cannot leak into the next example.
 * @param {import('playwright').Browser} browser Running Chromium instance.
 * @returns {Promise<import('playwright').Page>} An offline editor on its welcome screen.
 */
async function openEditor(browser) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 940 },
    reducedMotion: 'reduce',
  });
  await page.goto(pathToFileURL(resolve('dist/Settlers-II-Gold-editor.html')).href);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

/**
 * Reuse the independent binary fixture from the integration tests. Vite resolves
 * its TypeScript imports here only. The Pages publisher uses static assets.
 * @param {import('playwright').Page} page Fresh local editor.
 * @returns {Promise<void>} Resolves after the harbor has five extra boards.
 */
async function prepareHarbor(page) {
  const { module } = await runnerImport('./tests/fixtures/rttr.ts', { configFile: false });
  const { bytes } = module.rttrFixture({ packed: false });
  await page.getByTestId('file').setInputFiles({
    name: 'Island.sav',
    mimeType: 'application/octet-stream',
    buffer: bytes,
  });
  await page.getByTestId('building').selectOption('3');
  const boards = page.getByTestId('item-boards');
  assert.equal(await boards.inputValue(), '20');
  assert.equal(
    await page.locator('#original-boards .availability').first().textContent(),
    rttr.en.available + ' 18',
  );
  await boards.fill('25');
  await boards.blur();
}

// Build the standalone editor first, then rerun the publisher after capture.
const browser = await chromium.launch();
try {
  const page = await openEditor(browser);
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
  // Reuse the same draft to illustrate a cross-building view of the edited boards.
  await page.getByTestId('mode-find').click();
  for (const language of languages) {
    await picker.selectOption(language);
    await page.locator(`main[lang="${language}"]`).waitFor();
    captures[language].finder = await capture(page, language, 'finder');
  }
  await page.close();
  const harbor = await openEditor(browser);
  await prepareHarbor(harbor);
  for (const language of languages) {
    await harbor.getByTestId('language').selectOption(language);
    await harbor.locator(`main[lang="${language}"]`).waitFor();
    captures[language].rttr = await capture(harbor, language, 'rttr');
  }
  await harbor.close();
  const post = await openEditor(browser);
  const { module } = await runnerImport('./tests/fixtures/rttrMilitary.ts', { configFile: false });
  await post.getByTestId('file').setInputFiles({
    name: 'Frontier.sav',
    mimeType: 'application/octet-stream',
    buffer: module.militaryFixture({ packed: false }).bytes,
  });
  await post.getByTestId('mode-military').click();
  await post.getByTestId('post-24').click();
  await post.getByTestId('post-add').selectOption('2');
  await post.getByTestId('post-add-confirm').click();
  await post.getByTestId('post-coins').selectOption('3');
  await post.getByTestId('post-armor').selectOption('2');
  await post.getByTestId('post-batch').click();
  await post.getByTestId('batch-owner').selectOption('1');
  await post.getByTestId('batch-action').selectOption('fillRanks');
  assert.equal(await post.getByTestId('batch-units').innerText(), '12');
  for (const language of languages) {
    await post.getByTestId('language').selectOption(language);
    await post.locator(`main[lang="${language}"]`).waitFor();
    captures[language].military = await capture(post, language, 'military');
  }
  await writeFile('docs/images/captures.json', JSON.stringify(captures, null, 2) + '\n');
} finally {
  await browser.close();
}
