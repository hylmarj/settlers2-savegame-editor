import { describe, expect, it } from '@jest/globals';
import { findStockItems } from '../../../src/app/stockSearch';
import { languages } from '../../../src/i18n/Language';
import type { StockKey } from '../../../src/model/StockKey';
import { rttrVocabulary } from '../../fixtures/rttrVocabulary';

const inventory = Object.freeze(Object.keys(rttrVocabulary) as StockKey[]);

describe('Stock search', () => {
  it.each(languages)('finds all reviewed RttR names while editing in %s', (locale) => {
    for (const key of inventory) {
      // A player can type a name from a game installed in a different language.
      // Compare against the reviewed wire vocabulary, never the active UI catalog.
      for (const term of new Set(Object.values(rttrVocabulary[key].labels))) {
        const results = findStockItems(locale, 'rttr', inventory, term);
        expect({ term, first: results[0] }).toEqual({ term, first: key });
        expect(new Set(results).size).toBe(results.length);
      }
    }
  });

  it.each([
    ['en', 'Ham', 'ham', 'pigs'],
    ['es', 'Jamon', 'ham', 'pigs'],
    ['de', 'Schinken', 'ham', 'ham'],
    ['de', 'Gefreite', 'privates', 'corporals'],
  ] as const)(
    'uses the current game dictionary for %s queries such as %s',
    (language, query, gold, rttr) => {
      expect(findStockItems(language, 'gold', inventory, query)[0]).toBe(gold);
      expect(findStockItems(language, 'rttr', inventory, query)[0]).toBe(rttr);
    },
  );

  it.each([
    ['cs', 'desatnici', 'corporals'],
    ['de', 'schutzen', 'privates'],
    ['es', 'Tablones', 'boards'],
    ['fr', 'tireurs', 'privates'],
  ] as const)('keeps the RttR term %s/%s out of Gold', (language, query, item) => {
    expect(findStockItems(language, 'rttr', [item], query)).toEqual([item]);
    expect(findStockItems(language, 'gold', [item], query)).toEqual([]);
  });

  it.each([
    ['cs', '  prkno ', 'boards'],
    ['en', 'prken', 'boards'],
    ['cs', 'osly', 'packDonkeys'],
    ['cs', 'osel', 'packDonkeys'],
    ['cs', 'dřevo', 'logs'],
    ['cs', 'ZBROJE', 'armor'],
    ['cs', 'vojiny', 'privates'],
    ['cs', 'stavitelu\u030a', 'builders'],
    ['cs', 'generálové', 'generals'],
    ['de', 'armour', 'armor'],
    ['ru', '  PACK\t  donKeys  ', 'packDonkeys'],
    ['en', 'DONKEY', 'packDonkeys'],
    ['es', 'leNadores', 'woodcutters'],
    ['fr', '  pieces ', 'coins'],
    ['uk', 'В\u2019ЮЧНІ ВІСЛЮКИ', 'packDonkeys'],
    ['uk', 'вючні віслюки', 'packDonkeys'],
    ['ru', 'шахтеры', 'miners'],
    ['de', 'eisengiesser', 'ironFounders'],
    ['pl', 'mloty', 'hammers'],
    ['es', 'Prkn', 'boards'],
    ['fr', 'СТРОИТЕЛИ', 'builders'],
    ['de', 'or', 'gold'],
  ] as const)('recognizes %s input %s as %s', (locale, term, expected) => {
    expect(findStockItems(locale, 'rttr', inventory, term)[0]).toBe(expected);
  });

  it('orders tied results by the supplied catalog without mutating its input', () => {
    const keys = Object.freeze(['ironFounders', 'ironOre', 'iron'] as const);
    expect(findStockItems('en', 'rttr', keys, 'iron')).toEqual(['iron', 'ironFounders', 'ironOre']);
  });

  it('ranks the selected language above an English prefix and an inner match', () => {
    const keys = ['stones', 'miners', 'swords'] as const;
    expect(findStockItems('cs', 'rttr', keys, 'm')).toEqual(['swords', 'miners', 'stones']);
  });

  it('avoids incidental pieces of unrelated foreign labels in local searches', () => {
    expect(findStockItems('cs', 'rttr', inventory, 'maso')).toEqual(['ham']);
    expect(findStockItems('cs', 'rttr', inventory, 'mince')).toEqual(['coins']);
    expect(findStockItems('de', 'rttr', inventory, 'rustung')).toContain('armor');
  });

  it('matches Spanish job titles even if the input is a JavaScript property name', () => {
    expect(findStockItems('es', 'rttr', inventory, 'constructor')).toEqual([
      'builders',
      'shipwrights',
    ]);
  });

  it('keeps short fragments in the active and English dictionaries', () => {
    const keys = ['boards', 'stones', 'coal'] as const;
    expect(findStockItems('cs', 'rttr', keys, 'br')).toEqual([]);
    expect(findStockItems('cs', 'rttr', keys, 'bre')).toEqual(['boards']);
    expect(findStockItems('cs', 'rttr', keys, 'pr')).toEqual(['boards']);
    expect(findStockItems('cs', 'rttr', keys, 'bo')).toEqual(['boards']);
  });

  it.each(['', '  ', '\t\n'])('preserves browsing order for blank input %p', (term) => {
    expect(findStockItems('en', 'rttr', inventory, term)).toBe(inventory);
  });

  it.each(['[', '.*', '__proto__', '💰', 'a'.repeat(10000)])(
    'treats unusual query number %# as plain text',
    (term) => {
      expect(findStockItems('cs', 'rttr', inventory, term)).toEqual([]);
    },
  );

  it.each(['armor', 'zbroje', 'armour', 'wein'])(
    'cannot select an unavailable add-on by entering %s',
    (query) => {
      expect(findStockItems('cs', 'rttr', ['coins', 'boards'], query)).toEqual([]);
    },
  );
});
