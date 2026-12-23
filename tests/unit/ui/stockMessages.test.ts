/** @jest-environment jsdom */
import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/preact';
import { TextDecoder } from 'node:util';
import { dictionaries, languages } from '../../../src/i18n/locale';
import type { Language } from '../../../src/i18n/Language';
import { createSave, fixtureLayout } from '../../fixtures/createSave';
import { rttrFixture } from '../../fixtures/rttr';
import {
  batch,
  choose,
  click,
  control,
  downloadCopy,
  enter,
  mount,
  pick,
  previewBatch,
  quantity,
} from './fixture';

// jsdom supplies DOM controls but lacks the browser's UTF-8 decoder.
Object.defineProperty(globalThis, 'TextDecoder', { value: TextDecoder, configurable: true });

/**
 * Start at an HQ with two reserved boards, three armored privates and no add-ons.
 * @param bytes - Optional fixture overriding the normal reservations.
 * @returns A ready-to-edit document in the mounted application.
 */
async function openIsland(
  bytes = rttrFixture({ packed: false, wine: false, leather: false }).bytes,
): Promise<void> {
  const { read } = mount();
  read.mockResolvedValueOnce(bytes);
  pick('file', 'Island.sav');
  await screen.findByTestId('editor');
}

/** Independent vocabulary for the two production stages and the worker preview. */
const wording = {
  en: ['Meat', 'Ham', 'professions'],
  cs: ['Maso', 'Vepř', 'profesí'],
  de: ['Schinken', 'Fleisch', 'Berufe'],
  es: ['Carne', 'Jamón', 'oficios'],
  fr: ['Jambon (boucherie)', 'Jambon (élevage)', 'métiers'],
  ru: ['Мясо', 'Окорок (ветчина)', 'профессий'],
  uk: ["М'ясо", 'Окіст', 'професій'],
  pl: ['Mięso', 'Szynka', 'zawodów'],
} as const satisfies Record<Language, readonly [string, string, string]>;

/**
 * Check the field, its accessible name and its own review row together.
 * @param key - Stable key for the same production stage or rank in both editions.
 * @param label - Name shown by the selected edition and language.
 * @param amount - Unique quantity linking this label to the intended change.
 * @returns Nothing. A different or exchanged name fails the assertion.
 */
function checkEntry(
  key: 'ham' | 'pigs' | 'corporals' | 'officers',
  label: string,
  amount: number,
): void {
  const field = quantity(key);
  expect(field.labels?.[0]?.textContent).toBe(label);
  expect(field.getAttribute('aria-label')).toBe(label);
  const review = [...control('changes').querySelectorAll('button.change')];
  expect(
    review.find((button) => button.querySelector('span')?.textContent === label)?.querySelector('b')
      ?.textContent,
  ).toBe('0 → ' + amount);
}

it('keeps product and rank labels tied to their bytes when switching from Gold to RttR and back', async () => {
  const { read, download, confirm } = mount();
  confirm.mockReturnValue(true);
  const gold = Buffer.from(createSave());
  // The DOS inventory uses little-endian 16-bit fields for goods and soldiers.
  gold.writeUInt16LE(37, fixtureLayout.inventories + 14);
  gold.writeUInt16LE(48, fixtureLayout.inventories + 6);
  gold.writeUInt16LE(7, fixtureLayout.inventories + 108);
  gold.writeUInt16LE(9, fixtureLayout.inventories + 112);
  const island = rttrFixture({ packed: false });
  const expected = Buffer.from(island.raw);
  // RttR stores separate visible, available and global quantities for each row.
  for (const [row, amount] of [
    [32, 37],
    [33, 48],
    [island.goods + 22, 7],
    [island.goods + 24, 9],
  ] as const) {
    const start = island.locations[1]! + 9 * row;
    expected.writeUInt32BE(amount, start);
    expected.writeUInt32BE(amount, start + 4);
    expected.writeUInt32BE(200 + amount, island.totals[0]! + 4 * row);
  }
  for (const rttr of [false, true, false]) {
    if (rttr) read.mockResolvedValueOnce(island.bytes);
    pick('file', rttr ? 'Island.sav' : 'TRANS900.DAT');
    await screen.findByTestId('editor');
    enter('ham', 37);
    enter('pigs', 48);
    enter('corporals', 7);
    enter('officers', 9);
    for (const language of languages) {
      choose('language', language);
      const [meat, ham] = wording[language];
      const names = dictionaries[language].items;
      checkEntry('ham', rttr ? meat : names.ham, 37);
      checkEntry('pigs', rttr ? ham : names.pigs, 48);
      const czechRanks = rttr && language === 'cs';
      checkEntry('corporals', czechRanks ? 'Desátníci' : names.corporals, 7);
      checkEntry('officers', czechRanks ? 'Plukovníci' : names.officers, 9);
    }
    downloadCopy();
    const [file] = download.mock.calls.at(-1)!;
    expect(Buffer.from(file).equals(rttr ? island.encode(expected) : gold)).toBe(true);
    click('exit');
  }
});

const floors = [
  {
    item: 'boards',
    group: 'all',
    sibling: 'logs',
    minimum: 2,
    original: '20',
    limit: 30000,
    reason: 'reserved',
  },
  {
    item: 'privates',
    group: 'army',
    sibling: 'generals',
    minimum: 3,
    original: '10',
    limit: 9999,
    reason: 'protectedRank',
  },
] as const;

it.each(languages.flatMap((language) => floors.map((floor) => ({ language, ...floor }))))(
  'explains the $item floor in $language and preserves undo across a rejected batch',
  async ({ language, item, group, sibling, minimum, original, limit, reason }) => {
    await openIsland();
    choose('language', language);
    const t = dictionaries[language];
    enter(sibling, 17);
    enter(item, minimum - 1);
    const hint = document.getElementById('hint-' + item);
    expect(hint?.textContent).toBe(
      t.whole
        .replace('{minimum}', String(minimum))
        .replace('{limit}', limit.toLocaleString(language)) +
        ' ' +
        t[reason],
    );
    expect(quantity(item).getAttribute('aria-invalid')).toBe('true');
    enter(item, minimum);
    expect(screen.queryByTestId('invalid')).toBeNull();
    click('undo');
    click('undo');
    expect(quantity(item).value).toBe(original);

    previewBatch(group, 'set', limit + 1);
    expect(control('bulk-error').textContent).toBe(
      t.bulkErrors.amount
        .replace('{minimum}', String(minimum))
        .replace('{limit}', limit.toLocaleString(language)),
    );
    batch(group, 'set', minimum - 1);
    expect(control('bulk-error').textContent).toBe(
      t.items[item] + ' · ' + t.bulkMinimum.replace('{minimum}', String(minimum)) + ' ' + t[reason],
    );
    expect(control('amount').getAttribute('aria-invalid')).toBe('true');
    expect(quantity(item).value).toBe(original);
    expect(quantity(sibling).value).toBe('17');
    batch(group, 'set', minimum);
    expect(screen.queryByTestId('bulk-error')).toBeNull();
    expect(quantity(item).value).toBe(String(minimum));
    expect(quantity(sibling).value).toBe(String(minimum));
    click('undo');
    expect(quantity(item).value).toBe(original);
    expect(quantity(sibling).value).toBe('17');
    click('undo');
    expect(quantity(sibling).value).toBe('0');
    expect(control('undo')).toMatchObject({ disabled: true });
  },
);

it('asks for the original count if a reservation exceeds the editing ceiling', async () => {
  const { bytes } = rttrFixture({
    packed: false,
    mutate: (raw, at) => raw.writeUInt32BE(100000, at[1]!),
  });
  await openIsland(bytes);
  previewBatch('all', 'set', 'x');
  expect(control('bulk-error').textContent).toBe(
    'The minimum is 100,000. The batch cannot be applied.',
  );
  choose('operation', 'add');
  expect(control('bulk-error').textContent).toBe(
    'Enter a whole number from 0 to 30,000 for this group.',
  );
  enter('beer', 30000);
  expect(document.getElementById('hint-beer')?.textContent).toContain(
    'Keep the original quantity of 100,000.',
  );
  enter('beer', 100000);
  expect(screen.queryByTestId('invalid')).toBeNull();
});

it.each(['set', 'add'] as const)(
  'translates an open %s preview for professions without changing the operand',
  async (mode) => {
    await openIsland();
    enter('builders', 95);
    previewBatch('workers', mode, 12);
    for (const language of languages) {
      choose('language', language);
      const copy = control('bulk-preview').querySelector('span')?.textContent;
      expect(copy).toContain(wording[language][2]);
      expect(copy).toContain('26');
      expect(copy).toContain('12');
      if (mode === 'add') expect(copy).toContain('312');
      expect(control('bulk-preview').textContent).toContain(
        mode === 'set' ? '95 → 312' : '95 → 407',
      );
      expect(quantity('builders').value).toBe('95');
    }
  },
);
