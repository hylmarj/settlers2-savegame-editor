import { expect } from '@playwright/test';
import type { EditorPage } from './support/EditorPage';
import { expectOptionsToFit, expectPageToFit } from './support/layout';
import { it } from './support/scenarios';

it.use({ localFile: true });

/**
 * Compare text positions, not just container sizes. A right-aligned number
 * inside a correctly sized cell would pass a check of the cell alone.
 * @param editor - Open workspace with a rendered change summary.
 * @returns A promise resolved when both subtotals share the badge centre.
 */
async function expectAlignedCounts(editor: EditorPage): Promise<void> {
  const centres = await editor
    .control('review-scope')
    .locator('b')
    .evaluateAll((counts) =>
      counts.map((count) => {
        const range = document.createRange();
        range.selectNodeContents(count);
        const bounds = range.getBoundingClientRect();
        return bounds.left + bounds.width / 2;
      }),
    );
  expect(centres).toHaveLength(3);
  expect(
    Math.max(...centres) - Math.min(...centres),
    'Horizontal offset of review numbers',
  ).toBeLessThanOrEqual(1);
}

for (const width of [320, 1440]) {
  it(`centres the edited building and player counts in all three views at ${width}px`, async ({
    editor,
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await editor.language('cs');
    await editor.control('demo').click();
    await editor.enter('boards', 100);
    await editor.control('building').selectOption('3');
    await editor.enter('boards', 100);
    await editor.expectScope(2, 2, 1);
    await expectAlignedCounts(editor);
    // A wider badge must still determine the centre of the numeric column.
    await editor.batch('all', 'add', 1);
    await editor.expectScope(32, 2, 1);
    for (const mode of ['mode-find', 'mode-military'] as const) {
      await editor.control(mode).click();
      await expect(editor.control(mode)).toHaveAttribute('aria-pressed', 'true');
      await expectAlignedCounts(editor);
      await expectPageToFit(page);
    }
  });
}

/**
 * Check the native controls rather than the labels above them. Buttons must
 * align with the top of each menu or form a separate row below both menus.
 * @param editor - Open military view in the target language.
 * @param layout - Expected arrangement for the available space.
 * @returns A promise resolved once all seven controls fit and line up.
 */
async function expectFilterLayout(editor: EditorPage, layout: 'inline' | 'wrapped'): Promise<void> {
  const page = editor.page;
  const boxes = await page
    .locator('.post-filters select, .post-filters button')
    .evaluateAll((controls) =>
      controls.map((control) => {
        const { top, bottom, height } = control.getBoundingClientRect();
        return { top, bottom, height };
      }),
    );
  expect(boxes).toHaveLength(7);
  const menus = boxes.slice(0, 2);
  const buttons = boxes.slice(2);
  const player = menus[0]!;
  const first = buttons[0]!;
  expect(Math.abs(player.top - menus[1]!.top)).toBeLessThanOrEqual(1);
  if (layout === 'wrapped') {
    expect(first.top).toBeGreaterThanOrEqual(Math.max(...menus.map((menu) => menu.bottom)));
  }
  for (const button of buttons) {
    const row = layout === 'inline' ? player : first;
    expect(Math.abs(button.top - row.top)).toBeLessThanOrEqual(1);
  }
  for (const box of boxes) expect(Math.abs(box.height - player.height)).toBeLessThanOrEqual(1);
  await expectOptionsToFit(page, 'post-owner', 'post-type');
  await expectPageToFit(page);
}

it('aligns the military filters with the menus and wraps long translations as a group', async ({
  editor,
  page,
}) => {
  await editor.control('demo').click();
  await editor.control('mode-military').click();
  await page.setViewportSize({ width: 1440, height: 800 });
  await editor.language('cs');
  await expectFilterLayout(editor, 'inline');
  await page.setViewportSize({ width: 1100, height: 800 });
  await editor.language('fr');
  await expectFilterLayout(editor, 'wrapped');
});

it('keeps wider Czech filters beside both menus without clipping the selected labels', async ({
  editor,
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await editor.language('cs');
  await editor.control('demo').click();
  await editor.control('mode-military').click();
  // DejaVu Sans needs 636px for the five buttons. Exercise the same width
  // budget on machines with narrower fonts, without forcing a row position.
  await page.locator('.post-chips').evaluate((group) => {
    group.style.minInlineSize = '640px';
  });
  await expectFilterLayout(editor, 'inline');
});
