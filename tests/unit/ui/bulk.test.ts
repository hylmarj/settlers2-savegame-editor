/** @jest-environment jsdom */
import { beforeEach, describe, expect, it } from '@jest/globals';
import { screen } from '@testing-library/preact';
import { cs } from '../../../src/i18n/cs';
import { en } from '../../../src/i18n/en';
import { goods, ranks } from '../../../src/model/items';
import {
  batch,
  choose,
  click,
  control,
  enter,
  openFixture,
  previewBatch,
  quantity,
} from './fixture';

beforeEach(async () => {
  await openFixture();
});

describe('Bulk changes', () => {
  it.each([
    { group: 'building', amount: 2, delta: 6, before: 68, after: 74 },
    { group: 'building', amount: 15000, delta: 45000, before: 68, after: 45068 },
    { group: 'army', amount: 5000, delta: 25000, before: 22, after: 25022 },
    { group: 'food', amount: 0, delta: 0, before: 0, after: 0 },
  ] as const)(
    'reports the completed addition of $amount per item in $group without previewing another one',
    ({ group, amount, delta, before, after }) => {
      batch(group, 'add', amount);
      expect(control('amount')).toMatchObject({ value: '' });
      expect(control('undo')).toMatchObject({ disabled: delta === 0 });
      expect(screen.queryByTestId('bulk-error')).toBeNull();
      for (const [language, catalog] of [
        ['en', en],
        ['cs', cs],
      ] as const) {
        choose('language', language);
        const format = new Intl.NumberFormat(language).format;
        const expected =
          delta === 0
            ? catalog.batchUnchanged
            : catalog.batchAdded.replace('{delta}', format(delta));
        expect(control('bulk-result').textContent).toBe(
          expected + ' ' + control('bulk-target').textContent,
        );
        const preview = control('bulk-preview').textContent;
        expect(preview).toContain(format(before) + ' → ' + format(after));
        expect(preview).not.toContain(catalog.batchNote);
      }
    },
  );

  it.each([
    ['switching groups', () => choose('scope', 'food')],
    ['switching operations', () => choose('operation', 'set')],
    ['selecting another building', () => click('row-3')],
    ['editing by hand', () => enter('boards', 99)],
    ['undoing the change', () => click('undo')],
    ['restoring the inventory', () => click('reset')],
  ] as const)('clears the last addition after %s', (_, action) => {
    batch('building', 'add', 2);
    expect(control('bulk-result')).toBeDefined();
    action();
    expect(screen.queryByTestId('bulk-result')).toBeNull();
    expect(control('bulk-preview').textContent).toContain(en.batchNote);
  });

  it('keeps the result dismissed when undo restores a manually edited revision', () => {
    batch('building', 'add', 2);
    enter('boards', 15);
    click('undo');
    expect(quantity('boards').value).toBe('24');
    expect(screen.queryByTestId('bulk-result')).toBeNull();
  });

  it.each([
    ['en', 'This addition would exceed the limit for at least one item.'],
    ['cs', 'Přičtením by se překročil limit alespoň u jedné položky.'],
  ] as const)(
    'describes a pending overflow in %s without denying a manual edit',
    (language, text) => {
      choose('language', language);
      previewBatch('building', 'add', 1);
      enter('logs', 30000);
      expect(control('bulk-error').textContent).toBe(text);
      expect(quantity('logs').value).toBe('30000');
      expect(quantity('boards').value).toBe('22');
      click('undo');
      expect(quantity('logs').value).toBe('12');
      expect(screen.queryByTestId('bulk-error')).toBeNull();
    },
  );

  it('requires a new operand before adding again and preserves rejected input', () => {
    batch('building', 'add', 15000);
    click('apply');
    expect(control('amount').getAttribute('aria-invalid')).toBe('true');
    expect(screen.queryByTestId('bulk-result')).toBeNull();
    batch('building', 'add', 15000);
    control('amount').focus();
    expect(control('amount')).toMatchObject({ value: '15000' });
    expect(control('bulk-error').textContent).toContain(en.bulkErrors.overflow);
    expect(quantity('boards').value).toBe('15022');
    click('undo');
    expect(quantity('boards').value).toBe('22');
    expect(control('undo')).toMatchObject({ disabled: true });
  });

  it.each([
    {
      group: 'army',
      mode: 'add',
      count: 5,
      before: 22,
      after: 5022,
      effect: 'Add 1,000 to each of 5 ranks. Total increase of 5,000.',
    },
    {
      group: 'army',
      mode: 'set',
      count: 5,
      before: 22,
      after: 5000,
      effect: 'Set each of 5 ranks to 1,000.',
    },
    {
      group: 'building',
      mode: 'add',
      count: 3,
      before: 68,
      after: 3068,
      effect: 'Add 1,000 to each of 3 items. Total increase of 3,000.',
    },
    {
      group: 'equipment',
      mode: 'set',
      count: 3,
      before: 0,
      after: 3000,
      effect: 'Set each of 3 items to 1,000.',
    },
  ] as const)(
    'previews $mode for $group before changing the inventory',
    ({ group, mode, count, before, after, effect }) => {
      previewBatch(group, mode, 1000);
      const preview = control('bulk-preview');
      expect(preview.textContent).toContain(en.groups[group] + ' (' + count + ')');
      expect(preview.textContent).toContain(effect);
      expect(preview.textContent).toContain(before + ' → ' + after.toLocaleString('en'));
      expect(control('undo')).toMatchObject({ disabled: true });
      choose('language', 'cs');
      expect(preview.textContent).toContain(cs.groups[group] + ' (' + count + ')');
      expect(preview.textContent).toContain(before + ' → ' + after.toLocaleString('cs'));
      expect(preview.textContent).not.toContain(effect);
      expect(control('amount')).toMatchObject({ value: '1000' });
    },
  );

  it.each([
    ['army', 'Add 1 to each of 5 ranks.', 'Počet vojáků v každé z 5 hodností zvýšíš o 1.'],
    ['all', 'Add 1 to each of 31 items.', 'U každého z 31 druhů zboží zvýšíš počet o 1.'],
  ] as const)('describes an increment of one in both languages for %s', (group, english, czech) => {
    previewBatch(group, 'add', 1);
    expect(control('bulk-preview').textContent).toContain(english);
    choose('language', 'cs');
    expect(control('bulk-preview').textContent).toContain(czech);
  });

  it('identifies the exact player, warehouse and coordinates and clears the previous operand', () => {
    previewBatch('all', 'set', 75);
    click('row-3');
    expect(control('bulk-target').textContent).toBe('Player 1 · You · Warehouse 1 (31, 25)');
    expect(control('amount')).toMatchObject({ value: '' });
    expect(control('bulk-preview').textContent).toContain(en.batchNote);
    click('marker-5');
    expect(control('bulk-target').textContent).toBe('Player 2 · Opponent · Harbor 1 (62, 42)');
    choose('language', 'cs');
    expect(control('bulk-target').textContent).toContain(cs.opponent);
    expect(control('bulk-target').textContent).toContain(cs.harbor);
  });

  it.each([
    { issue: 'invalid', invalid: '', valid: '17' },
    { issue: 'overflow', invalid: '30000', valid: '29999' },
  ] as const)(
    'clears the stale $issue warning when the underlying inventory is fixed',
    ({ issue, invalid, valid }) => {
      enter('logs', invalid);
      batch('all', 'add', 1);
      expect(control('bulk-error').textContent).toContain(en.bulkErrors[issue]);
      enter('logs', valid);
      expect(screen.queryByTestId('bulk-error')).toBeNull();
      expect(control('amount')).toMatchObject({ value: '1' });
      click('undo');
      expect(control('bulk-error').textContent).toContain(en.bulkErrors[issue]);
      click('reset');
      expect(screen.queryByTestId('bulk-error')).toBeNull();
      click('apply');
      expect(quantity('logs').value).toBe('13');
    },
  );

  it('reports an empty quantity only after submission', () => {
    expect(screen.queryByTestId('bulk-error')).toBeNull();
    click('apply');
    expect(control('bulk-error').textContent).toBe(
      'Enter a whole number from 0 to 30,000 for this group.',
    );
    expect(control('amount').getAttribute('aria-invalid')).toBe('true');
    expect(control('undo')).toMatchObject({ disabled: true });
  });

  it('shows an unknown starting total when a replacement repairs an empty rank', () => {
    enter('officers', '');
    previewBatch('army', 'set', 100);
    expect(control('bulk-preview').textContent).toContain(en.unknownTotal + ' → 500');
    click('apply');
    expect(screen.queryByTestId('invalid')).toBeNull();
    expect(control('bulk-preview').textContent).toContain('500 → 500');
  });

  it.each([
    { group: 'building', representative: 'logs', outside: 'grain' },
    { group: 'food', representative: 'bread', outside: 'iron' },
    { group: 'mining', representative: 'gold', outside: 'hammers' },
    { group: 'tools', representative: 'hammers', outside: 'swords' },
    { group: 'equipment', representative: 'swords', outside: 'generals' },
  ] as const)('limits a $group batch to its own category', ({ group, representative, outside }) => {
    click('row-4');
    batch(group, 'set', 1010);
    expect(quantity(representative).value).toBe('1010');
    expect(quantity(outside).value).toBe('0');
    click('undo');
    expect(quantity(representative).value).toBe('0');
    expect(control('undo')).toMatchObject({ disabled: true });
  });

  it('applies each limit independently and undoes the entire goods operation in one step', () => {
    batch('army', 'add', 30);
    batch('all', 'set', 30000);
    for (const good of goods) expect(quantity(good).value).toBe('30000');
    for (const rank of ranks) expect(quantity(rank).value).toBe(rank === 'privates' ? '52' : '30');
    click('undo');
    expect(quantity('boards').value).toBe('22');
    expect(quantity('privates').value).toBe('52');
    click('undo');
    expect(quantity('privates').value).toBe('22');
  });

  it.each([
    { issue: 'amount', generals: '0', operand: '10000' },
    { issue: 'invalid', generals: '', operand: '1' },
    { issue: 'overflow', generals: '9999', operand: '1' },
  ] as const)(
    'reports $issue without applying a partial rank increase',
    ({ issue, generals, operand }) => {
      enter('generals', generals);
      batch('army', 'add', operand);
      expect(control('bulk-error').textContent).toContain(
        en.bulkErrors[issue].replace('{minimum}', '0').replace('{limit}', '9,999'),
      );
      choose('language', 'cs');
      expect(control('bulk-error').textContent).toContain(
        cs.bulkErrors[issue].replace('{minimum}', '0').replace('{limit}', '9\u00a0999'),
      );
      expect(quantity('generals').value).toBe(generals);
      expect(quantity('privates').value).toBe('22');
      batch('army', 'set', 9999);
      expect(screen.queryByTestId('bulk-error')).toBeNull();
      for (const rank of ranks) expect(quantity(rank).value).toBe('9999');
    },
  );
});
