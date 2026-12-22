import { expect } from '@playwright/test';
import { expectVisibleFocus } from './support/layout';
import { it } from './support/scenarios';

it.use({ localFile: true });

for (const { width, height, edge } of [
  { width: 640, height: 360, edge: 'page' },
  { width: 768, height: 1024, edge: 'directory' },
] as const) {
  it(`reveals a row clipped by the ${edge} when tabbing back from the player picker`, async ({
    loaded,
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await loaded.control('lang-cs').click();
    const harbor = loaded.control('row-5');
    await loaded.control('player').focus();
    // Reproduce the two scroll positions independently of the browser's
    // initial alignment. In both cases the center of the button is visible.
    await harbor.evaluate((row, boundary) => {
      const list = row.parentElement!;
      list.scrollTop = list.scrollHeight;
      const bounds = row.getBoundingClientRect();
      if (boundary === 'page') {
        window.scrollBy(0, bounds.top + bounds.height / 5);
      } else {
        list.scrollIntoView({ block: 'center' });
        list.scrollTop -= bounds.height * 0.4;
      }
    }, edge);
    await page.keyboard.press('Shift+Tab');
    await expectVisibleFocus(harbor);
    await loaded.expectRowInDirectory(5);
    await expect(loaded.control('building')).toHaveValue('0');
    await expect(loaded.control('undo')).toBeDisabled();
  });
}
