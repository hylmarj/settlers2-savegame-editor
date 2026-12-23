import type { StockKey } from '../model/StockKey';
import { extraArtwork } from './extra';
import { equipment } from './equipment';
import { food } from './food';
import { materials } from './materials';
import { military } from './military';
import { tools } from './tools';
import { svgImage } from './vector';

/** A new inventory key without matching artwork must fail the build. */
const artwork: Readonly<Record<StockKey, string>> = {
  ...extraArtwork,
  ...materials,
  ...food,
  ...tools,
  ...equipment,
  ...military,
};

const cache = new Map<StockKey, string>();

/**
 * Return original, text-free art for an inventory entry. Cache by item rather
 * than locale or building so repeated edits never regenerate the same data URL.
 * Render a localized name alongside the image and set its alt attribute to empty.
 *
 * @param item - The stable inventory key, independent of display language.
 * @returns The encoded 24 by 24 SVG, ready to assign to an image source.
 * @example
 * image.src = icon('boards');
 */
export function icon(item: StockKey): string {
  const existing = cache.get(item);
  if (existing !== undefined) return existing;
  const image = svgImage('0 0 24 24', artwork[item]);
  cache.set(item, image);
  return image;
}
