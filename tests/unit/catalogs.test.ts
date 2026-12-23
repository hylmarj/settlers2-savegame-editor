import { describe, expect, it } from '@jest/globals';
import { numbers } from '../../src/i18n/numbers';
import { dictionaries } from '../../src/i18n/locale';
import { goods, itemIds, ranks } from '../../src/model/items';
import { sections } from '../../src/model/sections';
import { groups } from '../../src/model/groups';

/**
 * Compare actual dictionary leaves, including field names and error messages.
 * Keep paths in assertion output so a missing translation is easy to locate.
 * @param node - Language catalog or one of its nested sections.
 * @param prefix - Dot-separated names of the containing sections.
 * @returns Each path paired with its displayed text.
 */
function messages(node: object, prefix = ''): Map<string, string> {
  const result = new Map<string, string>();
  for (const [key, value] of Object.entries(node)) {
    const path = prefix + key;
    if (typeof value === 'string') result.set(path, value);
    else for (const [name, text] of messages(value, path + '.')) result.set(name, text);
  }
  return result;
}

describe('Translation catalogs', () => {
  const english = messages(dictionaries.en);
  it.each(Object.entries(dictionaries))('supplies every label and error in %s', (id, catalog) => {
    const localized = messages(catalog);
    expect(catalog.locale).toBe(id);
    expect(new Set(localized.keys())).toEqual(new Set(english.keys()));
    expect([...localized].filter(([, text]) => !text.trim())).toEqual([]);
    expect(new Set(Object.keys(catalog.items))).toEqual(new Set(itemIds));
    expect(new Set(Object.keys(catalog.groups))).toEqual(new Set(Object.keys(groups)));
  });
  it.each([
    { locale: 'cs', unchanged: ['edition', 'slot'] },
    { locale: 'ru', unchanged: ['edition'] },
    { locale: 'uk', unchanged: ['edition'] },
    { locale: 'de', unchanged: ['edition'] },
    { locale: 'pl', unchanged: ['edition'] },
    { locale: 'es', unchanged: ['edition', 'total'] },
    { locale: 'fr', unchanged: ['edition', 'groups.building', 'total'] },
  ] as const)('leaves only the expected English labels in $locale', ({ locale, unchanged }) => {
    const same = [...messages(dictionaries[locale])].filter(
      ([path, text]) => english.get(path) === text,
    );
    expect(same.map(([path]) => path).sort()).toEqual(unchanged);
  });
  it('assigns every editable good to exactly one visible group and separates the army', () => {
    const displayed = Object.values(sections).flat();
    expect(displayed).toEqual(goods);
    expect(new Set([...displayed, ...ranks]).size).toBe(itemIds.length);
    expect(groups.army).toEqual(ranks);
    expect(groups.all).toEqual(displayed);
  });
});

describe('Quantities and translated templates', () => {
  it.each(Object.entries(dictionaries))(
    'keeps every numeric placeholder in %s',
    (language, catalog) => {
      const entries = messages(catalog);
      for (const [key, text] of messages(dictionaries.en)) {
        const expected = text.match(/\{\w+\}/g) ?? [];
        const actual = entries.get(key)?.match(/\{\w+\}/g) ?? [];
        expect({ language, key, slots: actual.sort() }).toEqual({
          language,
          key,
          slots: expected.sort(),
        });
      }
    },
  );
  it.each([
    { locale: 'fr', formatted: '30\u202f000', rank: '9\u202f999' },
    { locale: 'de', formatted: '30.000', rank: '9.999' },
    { locale: 'es', formatted: '30.000', rank: '9999' },
    { locale: 'pl', formatted: '30\u00a0000', rank: '9999' },
    { locale: 'en', formatted: '30,000', rank: '9,999' },
    { locale: 'cs', formatted: '30\u00a0000', rank: '9\u00a0999' },
    { locale: 'ru', formatted: '30\u00a0000', rank: '9\u00a0999' },
    { locale: 'uk', formatted: '30\u00a0000', rank: '9\u00a0999' },
  ] as const)('groups limits and repeated values in $locale', ({ locale, formatted, rank }) => {
    const t = dictionaries[locale];
    expect(numbers(t, '{rank} + {goods} + {rank}', { rank: 9999, goods: 30000 })).toBe(
      [rank, formatted, rank].join(' + '),
    );
  });
  it('refuses a translation with a missing number', () => {
    expect(() => numbers(dictionaries.en, '{count}', {})).toThrow(
      'Missing numeric value for count',
    );
  });
});
