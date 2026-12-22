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
 * Measure the chosen option with the browser's own font, inset and arrow.
 * A native select can truncate text even when its scrollWidth looks correct.
 * A detached clone has no layout, so insert a hidden, unconstrained copy for
 * the measurement and remove it before the next browser event.
 * @param scope - Group selector containing the current localized option.
 * @returns A promise resolved if its selected label fits without truncation.
 */
export async function expectOptionToFit(scope: Locator): Promise<void> {
  const measurement = await scope.evaluate((element: HTMLSelectElement) => {
    const probe = element.cloneNode(false) as HTMLSelectElement;
    const selected = element.selectedOptions[0]!;
    probe.append(selected.cloneNode(true));
    Object.assign(probe.style, {
      position: 'fixed',
      visibility: 'hidden',
      width: 'max-content',
      maxWidth: 'none',
    });
    element.after(probe);
    const needed = probe.getBoundingClientRect().width;
    probe.remove();
    return { label: selected.text, needed, width: element.getBoundingClientRect().width };
  });
  expect(measurement.needed, measurement.label).toBeLessThanOrEqual(measurement.width + 1);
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
