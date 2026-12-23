import { describe, expect, it } from '@jest/globals';
import { icon } from '../../src/icons/icon';
import { village } from '../../src/icons/village';
import { extras, workers } from '../../src/model/extra';
import { itemIds as gold } from '../../src/model/items';

const itemIds = [...gold, ...extras, ...workers];
const prefix = 'data:image/svg+xml;charset=utf-8,';

/**
 * Decode the exact resource handed to the browser. The editor must remain
 * usable without a server or a remote sprite sheet.
 *
 * @param url - A static image source produced by the illustration module.
 * @returns The standalone SVG document after checking its resource boundary.
 */
function decodeImage(url: string): string {
  expect(url.startsWith(prefix)).toBe(true);
  const svg = decodeURIComponent(url.slice(prefix.length));
  expect(svg).toMatch(/^<svg .*<\/svg>$/);
  expect(svg).toContain('shape-rendering="crispEdges"');
  expect(svg).toContain('<path ');
  expect(svg).not.toMatch(/<(script|image|foreignObject|text)\b|href="(?!#)/i);
  return svg;
}

describe('Offline artwork', () => {
  it.each(itemIds)('renders %s from a self-contained pixel grid', (key) => {
    const source = icon(key);
    expect(icon(key)).toBe(source);
    expect(decodeImage(source)).toContain('viewBox="0 0 24 24"');
  });

  it('distinguishes every pair of inventory items', () => {
    expect(new Set(itemIds.map(icon)).size).toBe(itemIds.length);
  });

  it('resolves every scenery reference within the welcome illustration', () => {
    const svg = decodeImage(village);
    expect(svg).toContain('viewBox="0 0 240 120"');
    const ids = Array.from(svg.matchAll(/ id="([^"]+)"/g), (match) => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
    const references = Array.from(svg.matchAll(/href="#([^"]+)"/g), (match) => match[1]);
    expect(references.length).toBeGreaterThan(0);
    expect(new Set(references)).toEqual(new Set(ids));
  });
});
