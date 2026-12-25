import { expect } from '@playwright/test';
import { renderedContrast } from './support/renderedContrast';
import { it } from './support/scenarios';

it.use({ localFile: true });

for (const [locale, home, opponent, headquarters] of [
  ['en', 'Player 1 · You', 'Player 2 · Opponent', 'Headquarters'],
  ['cs', 'Hráč 1 · Ty', 'Hráč 2 · Soupeř', 'Velitelství'],
] as const) {
  it(`keeps both selected inventory labels readable in ${locale} with native rendering`, async ({
    loaded,
  }) => {
    await loaded.language(locale);
    // Check both the initial selection and the opponent that prompted the report.
    // These captions come from the fixture, independent of the application's catalog.
    for (const [owner, label, address] of [
      ['0', home, `1 · ${headquarters} (14, 30)`],
      ['1', opponent, `4 · ${headquarters} (71, 25)`],
    ] as const) {
      if (owner !== '0') await loaded.control('player').selectOption(owner);
      for (const [name, expected] of [
        ['player', label],
        ['building', address],
      ] as const) {
        const control = loaded.control(name);
        await expect(control.locator('option:checked')).toHaveText(expected);
        const ratio = await renderedContrast(control);
        expect
          .soft(ratio, `Painted contrast of ${name} selector for ${label}`)
          .toBeGreaterThanOrEqual(4.5);
      }
    }
  });
}

it('measures a short native label independently of empty space and rejects faint text', async ({
  page,
}) => {
  // Keep the caption, colours and native arrow identical while the field grows.
  await page.setViewportSize({ width: 1100, height: 480 });
  await page.setContent(`
    <style>
      select { width: 180px; height: 42px; padding: 9px 10px; border: 2px solid black;
               color: #163d34; background: #fffcf4; font: 500 16px system-ui; }
    </style>
    <select><option>Hráč 1 · Ty</option></select>
  `);
  const control = page.getByRole('combobox');
  expect(await renderedContrast(control)).toBeGreaterThanOrEqual(4.5);
  await control.evaluate((element) => {
    element.style.width = '900px';
  });
  expect(await renderedContrast(control)).toBeGreaterThanOrEqual(4.5);
  // A strong outline must never compensate for low contrast or missing text.
  await page.addStyleTag({ content: 'select, option { color: #999; }' });
  const faint = await renderedContrast(control);
  expect(faint).toBeLessThan(4.5);
  await page.addStyleTag({ content: 'select, option { color: #fffcf4; }' });
  // WebKit can paint a slight gradient even with no visible letters.
  expect(await renderedContrast(control)).toBeLessThan(faint);
});
