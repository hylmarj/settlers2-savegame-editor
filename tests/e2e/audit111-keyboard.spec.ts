import { expectVisibleFocus } from './support/layout';
import { it } from './support/scenarios';

it.use({ localFile: true });

for (const { width, height, steps, item } of [
  { width: 360, height: 640, steps: 8, item: 'crucibles' },
  { width: 1280, height: 768, steps: 18, item: 'ironOre' },
] as const) {
  it(`keeps the active field visible after moving backwards by keyboard at ${width} pixels`, async ({
    page,
    loaded,
  }) => {
    await page.setViewportSize({ width, height });
    await loaded.control('lang-cs').click();
    await loaded.quantity('boats').click();
    // A later keypress can reveal a field that was obscured at an intermediate step.
    const active = page.locator('input[data-testid^="item-"]:focus');
    for (let step = 1; step <= steps; step++) {
      await page.keyboard.press('Shift+Tab');
      await expectVisibleFocus(step === steps ? loaded.quantity(item) : active);
    }
  });
}
