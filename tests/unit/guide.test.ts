import { describe, expect, it } from '@jest/globals';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { guideText } from '../../src/i18n/guide';
import { dictionaries, languages } from '../../src/i18n/locale';
import captures from '../../docs/images/captures.json';

const docs = join(__dirname, '../../docs');
const steps = ['welcome', 'rttr', 'editor'] as const;

describe('Illustrated quick starts', () => {
  it.each(languages)('links all three %s screenshots to the matching captures', (code) => {
    const source = readFileSync(join(docs, `quickstart-${code}.md`), 'utf8');
    const t = dictionaries[code];
    const details = guideText[code];
    const suffix = code === 'en' ? '.png' : `-${code}.jpg`;
    const alternatives = { welcome: t.start, rttr: details.screenshot, editor: t.screenshot };
    const links = Array.from(source.matchAll(/!\[([^\]]+)\]\(([^)]+)\)/g), (match) => [
      match[1],
      match[2],
    ]);
    expect(links).toEqual(steps.map((step) => [alternatives[step], 'images/' + step + suffix]));
    for (const step of steps) {
      const bytes = readFileSync(join(docs, 'images', step + suffix));
      expect(captures[code]).toHaveProperty(step, createHash('sha256').update(bytes).digest('hex'));
    }
    const prose = source.replaceAll('`', '');
    for (const note of [
      details.minimum,
      details.owners,
      details.harbor,
      details.helpers,
      details.copy,
    ]) {
      expect(prose).toContain(note);
    }
  });

  it('uses a distinct image for every step and language', () => {
    const hashes = languages.flatMap((code) => Object.values(captures[code]));
    expect(new Set(hashes).size).toBe(languages.length * steps.length);
  });
});
