import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';
import type { EditorFixtures } from './EditorFixtures';
import { EditorPage } from './EditorPage';

/**
 * Preserve an isolated browser context per scenario. The local variant blocks
 * networking before navigation, including during any lazy icon or locale load.
 *
 * @example it('opens the first slot', async ({ loaded }) => {
 *   await expect(loaded.quantity('boards')).toHaveValue('22');
 * });
 */
export const it = test.extend<EditorFixtures>({
  localFile: [false, { option: true }],
  editor: async ({ page, localFile, browserName }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    if (localFile) {
      page.on('request', (request) => {
        if (/^https?:/.test(request.url())) errors.push('Offline request: ' + request.url());
      });
      // Playwright's WebKit offline switch also disables file: navigation.
      // Block external requests explicitly there, leaving file: and blob: usable.
      if (browserName === 'webkit') {
        await page.context().route(/^https?:/, (route) => route.abort('internetdisconnected'));
      } else {
        await page.context().setOffline(true);
      }
      await page.goto(pathToFileURL(resolve('dist/Settlers-II-Gold-editor.html')).href);
    } else {
      await page.goto('./');
    }
    await use(new EditorPage(page));
    expect(errors).toEqual([]);
  },
  loaded: async ({ editor }, use) => {
    await editor.load();
    await use(editor);
  },
});
