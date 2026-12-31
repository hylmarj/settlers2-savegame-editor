import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Detect horizontal clipping inside a card as well as a too-wide document.
 * The map has a separate scroll surface for zooming and the directory may
 * scroll vertically. Neither should make the containing panel wider.
 * @param page - Landing screen or active editor at the viewport under test.
 * @returns A promise resolved once all visible regions fit within one CSS pixel.
 */
export async function expectPageToFit(page: Page): Promise<void> {
  const regions = page.locator(
    [
      'html',
      'header .bar',
      '.languages',
      '.panel',
      '[data-testid="apply"]',
      '.location',
      '.directory',
      '.switch-map',
      '.post-row',
      '.post-heading',
      '.post-meters',
      '.post-ranks',
      '.post-filters',
      '.post-chips button',
      '.batch-form',
      '.batch-preview',
      '.batch-rows',
      '.batch-receipt',
      '.find-row',
      '.find-amount',
      '.find-controls',
      '.post-list',
      '.snapshot > span',
      '.ranks',
      '.batch form',
      '.entries',
      '[data-testid="bulk-target"]',
      '[data-testid="bulk-preview"]',
      '[data-testid="review-scope"]',
    ].join(', '),
  );
  const clipped = await regions.evaluateAll((elements) =>
    elements.flatMap((element) => {
      const overflow = element.scrollWidth - element.clientWidth;
      if (overflow <= 1 || !element.clientWidth) return [];
      const name = element.getAttribute('data-testid') ?? (element.className || element.tagName);
      return [{ name, overflow }];
    }),
  );
  expect(clipped, 'Regions with horizontal overflow in CSS pixels').toEqual([]);
}

/**
 * Measure the selected labels in one browser call per locale. Every requested
 * menu must exist exactly once. Native selects can clip their text even with
 * no scroll overflow, so measure an unconstrained copy with the same arrow,
 * font and padding beside each original. Remove the copies before returning.
 * @param page - Active editor after a language or viewport change.
 * @param ids - Test IDs of the native selects required by this scenario.
 * @returns A promise resolved if every selected label fits within one CSS pixel.
 * @example await expectOptionsToFit(page, 'player', 'building');
 */
export async function expectOptionsToFit(page: Page, ...ids: string[]): Promise<void> {
  const measurements = await page.evaluate((names) => {
    const menus = names.map((name) => {
      const matches = document.querySelectorAll(`select[data-testid="${name}"]`);
      const select = matches[0];
      if (matches.length !== 1 || !(select instanceof HTMLSelectElement)) {
        throw new Error(`Expected one ${name} menu, found ${matches.length}`);
      }
      const selected = select.selectedOptions[0];
      if (!selected) throw new Error(`No selection in ${name}`);
      const probe = select.cloneNode(false) as HTMLSelectElement;
      probe.append(selected.cloneNode(true));
      Object.assign(probe.style, {
        position: 'fixed',
        visibility: 'hidden',
        width: 'max-content',
        maxWidth: 'none',
      });
      return {
        name,
        select,
        probe,
        label: selected.text,
        width: select.getBoundingClientRect().width,
      };
    });
    try {
      for (const { select, probe } of menus) select.after(probe);
      return menus.map(({ name, probe, label, width }) => ({
        label: `${document.documentElement.lang} · ${innerWidth}px · ${name} · ${label}`,
        needed: probe.getBoundingClientRect().width,
        width,
      }));
    } finally {
      for (const { probe } of menus) probe.remove();
    }
  }, ids);
  for (const { label, width, needed } of measurements) {
    expect(needed, label).toBeLessThanOrEqual(width + 1);
  }
}

/**
 * Check focus against the rendered stack. The center can remain visible
 * while the page, a nested list or the sticky bar clips an edge. A button
 * can contain an icon or a label that receives the hit on its behalf.
 * @param field - The control expected to receive keyboard focus.
 * @returns A promise that resolves when the top, center and bottom are reachable.
 */
export async function expectVisibleFocus(field: Locator): Promise<void> {
  await expect(field).toBeFocused();
  await expectUnobscured(field);
}

/**
 * Check the vertical extent against actual painted content. A viewport
 * intersection alone misses a sticky toolbar drawn over the target.
 * @param field - Visible input, button or advisory to sample.
 * @returns A promise resolved when all three hit tests reach the target.
 */
export async function expectUnobscured(field: Locator): Promise<void> {
  await expect
    .poll(() =>
      field.evaluate((control) => {
        const bounds = control.getBoundingClientRect();
        const x = bounds.left + bounds.width / 2;
        const samples = [bounds.top + 1, bounds.top + bounds.height / 2, bounds.bottom - 1];
        return samples.flatMap((y) => {
          const hit = document.elementFromPoint(x, y);
          if (control.contains(hit)) return [];
          return [
            {
              field: control.getAttribute('data-testid') ?? control.tagName,
              x,
              y,
              coveredBy:
                hit?.getAttribute('data-testid') ??
                hit?.className ??
                hit?.tagName ??
                'outside viewport',
            },
          ];
        });
      }),
    )
    .toEqual([]);
}
