import { createHash } from 'node:crypto';
import captures from '../../docs/images/captures.json' with { type: 'json' };
import { expect, type Page } from '@playwright/test';
import metadata from '../../package.json' with { type: 'json' };
import { guideText } from '../../src/i18n/guide';
import type { Language } from '../../src/i18n/Language';
import { languages, dictionaries } from '../../src/i18n/locale';
import { it } from './support/scenarios';
import { expectPageToFit } from './support/layout';

const origin = 'https://hylmarj.github.io/settlers2-savegame-editor/';

/**
 * The visible action follows GitHub's latest release, even on an older site.
 * The application metadata below continues to describe that particular build.
 * @param page - Static guide, static editor or running application.
 * @param code - Expected language of the accessible link name.
 * @returns A promise that resolves when the public offline link is correct.
 */
async function expectLatestDownload(page: Page, code: Language): Promise<void> {
  const link = page.getByRole('link', { name: dictionaries[code].offline, exact: true });
  await expect(link).toHaveAttribute(
    'href',
    'https://github.com/hylmarj/settlers2-savegame-editor/releases/latest',
  );
}

/**
 * Define the external URL contract independently from the publisher.
 * @param code - Locale or the hreflang fallback.
 * @returns Project-relative editor directory.
 */
function route(code: Language | 'x-default'): string {
  return code === 'en' || code === 'x-default' ? '' : code + '/';
}

/**
 * Check both the language of the resolved URL and the contents returned by the
 * server. The digest manifest is recorded at capture time after verifying visible
 * controls. A different locale has the same width and could share the same alt text.
 * @param page - Loaded guide in the local Pages preview.
 * @param code - Expected language, independently selected by the test.
 * @returns A promise resolved after all five illustrations have been verified.
 */
async function expectIllustrations(page: Page, code: Language): Promise<void> {
  const images = await page.locator('article img').evaluateAll((nodes) =>
    nodes.map((node) => {
      const { currentSrc, naturalWidth, alt } = node as HTMLImageElement;
      return { currentSrc, naturalWidth, alt };
    }),
  );
  const directory = new URL(code === 'en' ? '../images/' : '../../images/', page.url());
  const suffix = code === 'en' ? '.png' : `-${code}.jpg`;
  const screens = ['welcome', 'editor', 'finder', 'rttr', 'military'] as const;
  const t = dictionaries[code];
  const alternatives = {
    military: t.posts.alt,
    welcome: t.start,
    editor: t.screenshot,
    finder: t.finder.alt,
    rttr: guideText[code].screenshot,
  };
  expect(images).toEqual(
    screens.map((screen) => ({
      currentSrc: new URL(screen + suffix, directory).href,
      naturalWidth: 1280,
      alt: alternatives[screen],
    })),
  );
  for (const [index, screen] of screens.entries()) {
    const url = images[index]!.currentSrc;
    const response = await page.request.get(url);
    expect(response.ok(), url).toBe(true);
    const digest = createHash('sha256')
      .update(await response.body())
      .digest('hex');
    expect(captures[code], url).toHaveProperty(screen, digest);
    await response.dispose();
  }
}

/**
 * Check what a crawler can read in the HTML without executing a script.
 * @param page - Browser page with JavaScript disabled.
 * @param code - Requested editor language.
 * @param guide - Whether this is the manual linked from the editor.
 * @returns A promise resolved after testing the static navigation and metadata.
 */
async function expectStaticPage(page: Page, code: Language, guide: boolean): Promise<void> {
  const t = dictionaries[code];
  const suffix = guide ? 'guide/' : '';
  const url = origin + route(code) + suffix;
  const title = guide ? t.guideTitle : t.pageTitle;
  await expect(page.locator('html')).toHaveAttribute('lang', code);
  await expect(page).toHaveTitle(title);
  await expectLatestDownload(page, code);
  await expect(page.locator('h1')).toHaveText(title);
  await expect(page.locator('article')).toContainText('TRANS900.DAT');
  await expect(page.locator('article')).toContainText('.sav');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', url);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', url);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    origin + 'images/preview.png',
  );
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    guide ? t.tagline : t.description,
  );
  const links = await page
    .locator('link[hreflang]')
    .evaluateAll((nodes) =>
      nodes.map((link) => [link.getAttribute('hreflang'), link.getAttribute('href')]),
    );
  expect(links).toEqual(
    [...languages, 'x-default' as const].map((lang) => [lang, origin + route(lang) + suffix]),
  );
  await expect(page.locator('a[hreflang]')).toHaveCount(languages.length);
  const schema = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent())!,
  );
  expect(schema).toMatchObject({
    name: title,
    url,
    inLanguage: code,
    '@type': guide ? 'WebPage' : 'SoftwareApplication',
  });
  if (guide) {
    await expect(page.locator('article')).toContainText(t.helpRttr);
    await expect(page.getByRole('heading', { name: t.finder.title, exact: true })).toBeVisible();
    const details = guideText[code];
    for (const paragraph of [
      t.finder.help,
      t.finder.confirm,
      details.example,
      details.minimum,
      details.owners,
      t.helpNoStorage,
      t.helpHeadquarters,
      t.helpGoldScope,
      t.helpWorkers,
      t.postBatch.help,
      t.postBatch.protected,
      details.harbor,
      details.helpers,
      details.copy,
    ]) {
      await expect(page.locator('article')).toContainText(paragraph);
    }
    await expectIllustrations(page, code);
  } else {
    const image = code === 'en' ? 'editor.png' : `editor-${code}.jpg`;
    expect(schema.screenshot).toBe(origin + 'images/' + image);
    expect(schema).toMatchObject({ softwareVersion: metadata.version, offers: { price: 0 } });
    expect(schema.downloadUrl).toContain(
      `/v${metadata.version}/Settlers-II-Editor-v${metadata.version}.html`,
    );
  }
  await expectPageToFit(page);
}

it.describe('Static publication', () => {
  it.use({ javaScriptEnabled: false });
  for (const code of languages) {
    it(`serves the editor and illustrated guide in ${code} without JavaScript`, async ({
      page,
    }) => {
      const address = './' + route(code);
      await page.goto(address);
      await expectStaticPage(page, code, false);
      await page.locator('a.open').click();
      await page.waitForLoadState();
      await expectStaticPage(page, code, true);
      await page.locator('a.open').click();
      await expect(page).toHaveURL(address);
    });
  }
  it('lists every language and guide exactly once in the sitemap', async ({ request }) => {
    const response = await request.get('./sitemap.xml');
    expect(response.ok()).toBe(true);
    const urls = Array.from(
      (await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g),
      (match) => match[1],
    );
    expect(urls.sort()).toEqual(
      languages.flatMap((code) => [origin + route(code), origin + route(code) + 'guide/']).sort(),
    );
  });
});

it('opens a localized address and switches it without losing a draft', async ({ editor, page }) => {
  await page.goto('./de/?from=test#start');
  await expect(editor.control('language')).toHaveValue('de');
  await editor.control('demo').click();
  await editor.enter('boards', 271);
  for (const code of ['pl', 'es', 'fr', 'uk', 'en'] as const) {
    await editor.language(code);
    await expect(editor.quantity('boards')).toHaveValue('271');
    await expectLatestDownload(page, code);
    await expect(page).toHaveURL('./' + route(code) + '?from=test#start');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      origin + route(code),
    );
    await expect(
      page.getByRole('link', { name: dictionaries[code].guide, exact: true }),
    ).toHaveJSProperty('href', new URL('./guide/', page.url()).href);
  }
});

it('restores the address and active language when navigating between section links', async ({
  editor,
  page,
}) => {
  await editor.control('demo').click();
  await editor.enter('boards', 246);
  await page.locator('a[href="#goods"]').click();
  await expect(page).toHaveURL('./#goods');
  await editor.language('de');
  await expect(page).toHaveURL('./de/#goods');
  await page.goBack();
  await expect(page).toHaveURL('./');
  await expect(editor.control('language')).toHaveValue('en');
  await editor.language('pl');
  await expect(page).toHaveURL('./pl/');
  await page.goForward();
  await expect(page).toHaveURL('./de/#goods');
  await expect(editor.control('language')).toHaveValue('de');
  await expect(editor.quantity('boards')).toHaveValue('246');
});
