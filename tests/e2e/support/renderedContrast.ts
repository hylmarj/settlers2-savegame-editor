import type { Locator } from '@playwright/test';

/**
 * Sample the painted caption of a left-aligned native selector at device resolution.
 * Some native themes paint a light control even when computed CSS reports dark green.
 * Use the measured label width only to locate the text. Colours come from the
 * screenshot so an unreadable native theme still fails. Percentiles reject isolated
 * pixels and work for both light and dark themes.
 * @param control - Visible player or building selector containing the fixture label.
 * @returns Ratio of light to dark relative luminance, with the standard 0.05 offset.
 * @example const ratio = await renderedContrast(loaded.control('player'));
 */
export async function renderedContrast(control: Locator): Promise<number> {
  await control.evaluate(async () => {
    await document.fonts.ready;
  });
  const png = await control.screenshot({ scale: 'device', animations: 'disabled' });
  return control.evaluate(
    async (element: HTMLSelectElement, source) => {
      const image = new Image();
      image.src = source;
      await image.decode();
      const canvas = document.createElement('canvas');
      const width = (canvas.width = image.naturalWidth);
      const height = (canvas.height = image.naturalHeight);
      const context = canvas.getContext('2d')!;
      context.drawImage(image, 0, 0);
      const style = getComputedStyle(element);
      const label = element.selectedOptions[0]!.label;
      context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const box = element.getBoundingClientRect();
      const scale = width / box.width;
      const inset = parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
      // A fixed fraction of a wide field can miss the first letters entirely.
      // Allow for native text insets, but keep the disclosure arrow out of the crop.
      const left = Math.ceil(inset * scale);
      const right = Math.floor(
        Math.min(inset + context.measureText(label).width + 4, box.width - 24) * scale,
      );
      const pixels = context.getImageData(
        left,
        Math.floor(height * 0.225),
        right - left,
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
