import { expect, type Locator } from '@playwright/test';
import { it } from './support/scenarios';

it.use({ localFile: true });

/**
 * Estimate contrast from the rendered text and background of a populated selector.
 * Some native themes paint a light control even when computed CSS reports dark green.
 * The sample omits the border, focus outline and arrow. The 1st and 99th percentiles
 * suppress isolated pixels without making an assumption about the colour scheme.
 * @param control - Visible player or building selector containing the fixture label.
 * @returns Ratio of light to dark relative luminance, with the standard 0.05 offset.
 * @example const ratio = await renderedContrast(loaded.control('player'));
 */
async function renderedContrast(control: Locator): Promise<number> {
  const png = await control.screenshot({ scale: 'css', animations: 'disabled' });
  return control.evaluate(
    async (_, source) => {
      const image = new Image();
      image.src = source;
      await image.decode();
      const canvas = document.createElement('canvas');
      const width = (canvas.width = image.naturalWidth);
      const height = (canvas.height = image.naturalHeight);
      const context = canvas.getContext('2d')!;
      context.drawImage(image, 0, 0);
      const pixels = context.getImageData(
        Math.floor(width * 0.08),
        Math.floor(height * 0.225),
        Math.floor(width * 0.72),
        Math.floor(height * 0.55),
      ).data;
      const linear = Array.from({ length: 256 }, (_, byte) => {
        const level = byte / 255;
        return level <= 0.04045 ? level / 12.92 : ((level + 0.055) / 1.055) ** 2.4;
      });
      const samples: number[] = [];
      for (let i = 0; i < pixels.length; i += 4) {
        samples.push(
          0.2126 * linear[pixels[i]!]! +
            0.7152 * linear[pixels[i + 1]!]! +
            0.0722 * linear[pixels[i + 2]!]!,
        );
      }
      samples.sort((a, b) => a - b);
      const margin = Math.floor(samples.length / 100);
      return (samples[samples.length - 1 - margin]! + 0.05) / (samples[margin]! + 0.05);
    },
    'data:image/png;base64,' + png.toString('base64'),
  );
}

for (const [locale, home, opponent, headquarters] of [
  ['en', 'Player 1 · You', 'Player 2 · Opponent', 'Headquarters'],
  ['cs', 'Hráč 1 · Ty', 'Hráč 2 · Soupeř', 'Velitelství'],
] as const) {
  it(`keeps both selected inventory labels readable in ${locale} with native rendering`, async ({
    loaded,
  }) => {
    await loaded.control(`lang-${locale}`).click();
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
