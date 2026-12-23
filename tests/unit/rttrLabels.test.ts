import { describe, expect, it } from '@jest/globals';
import { languages } from '../../src/i18n/Language';
import { rttr } from '../../src/i18n/rttr';
import { extraArtwork } from '../../src/icons/extra';
import { extras, workers } from '../../src/model/extra';

const inventory = [...extras, ...workers];
const headings = ['workers', 'extras', 'available', 'minimum'] as const;

describe('Return to the Roots inventory labels', () => {
  it.each(languages)('distinguishes every trade and product in %s', (locale) => {
    const labels = rttr[locale];
    expect(new Set(Object.keys(labels))).toEqual(new Set([...inventory, ...headings]));
    expect(new Set(inventory.map((key) => labels[key])).size).toBe(inventory.length);
    expect(Object.values(labels).filter((label) => !label.trim())).toEqual([]);
  });

  it.each([
    ['en', 'Grape growers', 'Winemakers', 'Hides', 'Leather'],
    ['cs', 'Vinohradníci', 'Vinaři', 'Surové kůže', 'Vyčiněná kůže'],
    ['ru', 'Виноградари', 'Виноделы', 'Шкуры', 'Кожа'],
    ['uk', 'Виноградарі', 'Винороби', 'Шкури', 'Вичинена шкіра'],
    ['de', 'Weinbauern', 'Kellermeister', 'Tierhäute', 'Leder'],
    ['pl', 'Plantatorzy winorośli', 'Winiarze', 'Surowe skóry', 'Wyprawiona skóra'],
    ['es', 'Viticultores', 'Vinicultores', 'Pieles', 'Cuero'],
    ['fr', 'Viticulteurs', 'Vinificateurs', 'Peaux', 'Cuir'],
  ] as const)('labels both processing stages in %s', (locale, ...expected) => {
    const labels = rttr[locale];
    expect([labels.winegrowers, labels.vintners, labels.skins, labels.leather]).toEqual(expected);
  });

  it('gives each additional inventory entry its own offline artwork', () => {
    expect(new Set(Object.keys(extraArtwork))).toEqual(new Set(inventory));
    expect(new Set(Object.values(extraArtwork)).size).toBe(inventory.length);
    expect(Object.values(extraArtwork).join('')).not.toMatch(/<(script|image|text)\b|href=|url\(/i);
  });
});
