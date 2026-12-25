/** @jest-environment jsdom */
import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/preact';
import { TextDecoder } from 'node:util';
import { dictionaries, languages } from '../../../src/i18n/locale';
import type { Language } from '../../../src/i18n/Language';
import { createSave, fixtureLayout } from '../../fixtures/createSave';
import { inventoryContract } from '../../fixtures/inventoryContract';
import { rttrFixture } from '../../fixtures/rttr';
import { rttrVocabulary } from '../../fixtures/rttrVocabulary';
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

/** The worker preview counts categories, including pack donkeys and any optional jobs. */
const professionTerm = {
  en: 'categories',
  cs: 'skupin',
  de: 'Gruppen',
  es: 'categorías',
  fr: 'catégories',
  ru: 'категорий',
  uk: 'категорій',
  pl: 'kategorii',
} as const satisfies Record<Language, string>;

// These products and ranks share editor keys but have different wire positions
// and, in some languages, different names in the two games.
const changedKeys = [
  'ham',
  'pigs',
  'privates',
  'corporals',
  'sergeants',
  'officers',
  'generals',
] as const;

/**
 * Build a reference export for each edition without invoking either encoder's
 * inventory logic. The first private count differs between the two fixtures.
 * @returns Original SAV, both expected downloads and the names and counts to check.
 */
function expectedChanges() {
  const gold = Buffer.from(createSave());
  const island = rttrFixture({ packed: false, version: 15 });
  const expected = Buffer.from(island.raw);
  const changes = changedKeys.map((key) => {
    const [, offset, goldLabels] = inventoryContract.find(([item]) => item === key)!;
    const { row, labels } = rttrVocabulary[key];
    const value = 100 + row;
    const dos = fixtureLayout.inventories + offset;
    const beforeGold = gold.readUInt16LE(dos);
    gold.writeUInt16LE(value, dos);

    // Keep the reservation and update the player's total by the same delta.
    const start = island.locations[1]! + 9 * row;
    const total = island.totals[0]! + 4 * row;
    const beforeRttr = expected.readUInt32BE(start);
    const delta = value - beforeRttr;
    expected.writeUInt32BE(value, start);
    expected.writeUInt32BE(expected.readUInt32BE(start + 4) + delta, start + 4);
    expected.writeUInt32BE(expected.readUInt32BE(total) + delta, total);

    return {
      key,
      value,
      gold: { before: beforeGold, labels: goldLabels },
      rttr: { before: beforeRttr, labels },
    };
  });
  return { changes, bytes: island.bytes, downloads: { gold, rttr: island.encode(expected) } };
}

/**
 * Check field text, accessible name, and the change list against the same
 * independently reviewed vocabulary after each language switch.
 * @param changes - Expected counts and names for both editions.
 * @param edition - Edition currently open in the shared application instance.
 * @param language - Language selected in the editor.
 * @returns Nothing. Any missing, duplicated or swapped label fails the check.
 */
function checkEntries(
  changes: ReturnType<typeof expectedChanges>['changes'],
  edition: 'gold' | 'rttr',
  language: Language,
): void {
  const review = [...control('changes').querySelectorAll('button.change')];
  expect(review).toHaveLength(changes.length);
  for (const change of changes) {
    const { before, labels } = change[edition];
    const label = labels[language];
    const field = quantity(change.key);
    expect(field.labels?.[0]?.textContent).toBe(label);
    expect(field.getAttribute('aria-label')).toBe(label);
    expect(field.value).toBe(String(change.value));
    const entry = review.find((button) => button.querySelector('span')?.textContent === label);
    expect(entry?.querySelector('b')?.textContent).toBe(before + ' → ' + change.value);
  }
}

it('keeps product and rank labels tied to their bytes when switching from Gold to RttR and back', async () => {
  const { read, download, confirm } = mount();
  confirm.mockReturnValue(true);
  const { changes, bytes, downloads } = expectedChanges();
  for (const edition of ['gold', 'rttr', 'gold'] as const) {
    if (edition === 'rttr') read.mockResolvedValueOnce(bytes);
    pick('file', edition === 'rttr' ? 'Island.sav' : 'TRANS900.DAT');
    await screen.findByTestId('editor');
    for (const { key, value } of changes) enter(key, value);
    for (const language of languages) {
      choose('language', language);
      checkEntries(changes, edition, language);
    }
    downloadCopy();
    const [file] = download.mock.calls.at(-1)!;
    expect(Buffer.from(file).equals(downloads[edition])).toBe(true);
    click('exit');
  }
  expect(download).toHaveBeenCalledTimes(3);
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
      rttrVocabulary[item].labels[language] +
        ' · ' +
        t.bulkMinimum.replace('{minimum}', String(minimum)) +
        ' ' +
        t[reason],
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
      expect(copy).toContain(professionTerm[language]);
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
