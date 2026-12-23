/** @jest-environment jsdom */
import { beforeEach, describe, expect, it } from '@jest/globals';
import { fireEvent, screen, waitFor, within } from '@testing-library/preact';
import { cs } from '../../../src/i18n/cs';
import { en } from '../../../src/i18n/en';
import { dictionaries } from '../../../src/i18n/locale';
import { inventoryContract } from '../../fixtures/inventoryContract';
import { choose, click, control, enter, openFixture, quantity } from './fixture';

beforeEach(async () => {
  await openFixture();
});

describe('Inventory navigation', () => {
  it.each([
    { path: 'list', item: 'logs', value: '4', id: 3, move: () => click('row-3') },
    {
      path: 'building selector',
      item: 'boards',
      value: '17',
      id: 3,
      move: () => choose('building', '3'),
    },
    {
      path: 'player selector',
      item: 'generals',
      value: '2',
      id: 1,
      move: () => choose('player', '1'),
    },
    { path: 'map', item: 'boards', value: '8', id: 5, move: () => click('marker-5') },
  ] as const)(
    'isolates identical field values after switching via the $path',
    ({ item, value, id, move }) => {
      // jsdom cannot replay native text undo. A new node is the boundary that
      // keeps the browser's editing history attached to the original input.
      const previous = quantity(item);
      enter(item, value);
      expect(quantity(item)).toBe(previous);
      move();
      expect(control('building')).toMatchObject({ value: String(id) });
      expect(previous.isConnected).toBe(false);
      expect(quantity(item).value).toBe(value);
      expect(
        screen.getByRole('textbox', { name: en.items[item], description: 'Original ' + value }),
      ).toBe(quantity(item));
      expect(screen.queryByTestId('edits-' + id)).toBeNull();
      click('undo');
      expect(control('building')).toMatchObject({ value: '0' });
      expect(control('undo')).toMatchObject({ disabled: true });
      move();
      expect(quantity(item).value).toBe(value);
    },
  );

  it.each([
    { name: 'Enter', key: 'Enter' },
    { name: 'Space', key: ' ' },
  ])('selects a warehouse with $name and targets the correct inventory', ({ key }) => {
    const marker = control('marker-3');
    expect(fireEvent.keyDown(marker, { key })).toBe(false);
    expect(control('building')).toMatchObject({ value: '3' });
    expect(control('row-3').getAttribute('aria-pressed')).toBe('true');
    enter('boards', 444);
    click('marker-0');
    expect(quantity('boards').value).toBe('22');
    expect(control('row-3').textContent).toContain('444');
  });

  it('remembers the last building for each player across map, row and menu navigation', () => {
    click('marker-3');
    expect(quantity('boards').value).toBe('17');
    choose('player', '1');
    expect(control('building')).toMatchObject({ value: '1' });
    choose('building', '5');
    expect(control('marker-5').getAttribute('aria-pressed')).toBe('true');
    choose('player', '0');
    expect(control('building')).toMatchObject({ value: '3' });
    click('row-4');
    expect(quantity('boards').value).toBe('0');
    choose('player', '1');
    expect(control('building')).toMatchObject({ value: '5' });
    expect(quantity('generals').value).toBe('4');
  });

  it('translates each field and the active review while preserving invalid text', async () => {
    click('marker-5');
    enter('boards', 1234);
    enter('generals', '1e3');
    click('row-4');
    for (const language of ['cs', 'ru', 'uk', 'en'] as const) {
      const catalog = dictionaries[language];
      choose('language', language);
      for (const [item, , labels] of inventoryContract) {
        expect(quantity(item).getAttribute('aria-label')).toBe(labels[language]);
      }
      expect(control('changes').textContent).toContain(catalog.items.boards);
      expect(control('invalid').textContent).toContain(catalog.invalid);
      expect(control('opponent').textContent).toContain(catalog.opposing);
      expect(control('marker-5').getAttribute('aria-label')).toContain(catalog.harbor);
      expect(control('row-5').textContent).toContain(catalog.harbor);
    }
    const repair = within(control('changes')).getByRole('button', { name: /Generals/ });
    fireEvent.click(repair);
    await waitFor(() => expect(document.activeElement).toBe(quantity('generals')));
    expect(control('building')).toMatchObject({ value: '5' });
    expect(quantity('generals').value).toBe('1e3');
    expect(quantity('generals').getAttribute('aria-invalid')).toBe('true');
    enter('generals', 9999);
    expect(screen.queryByTestId('invalid')).toBeNull();
    expect(quantity('boards').value).toBe('1234');
  });

  it('closes a typing gesture on blur even when the same field is edited again', () => {
    enter('logs', '70');
    enter('logs', '7', '78', '789');
    click('undo');
    expect(quantity('logs').value).toBe('70');
    click('undo');
    expect(quantity('logs').value).toBe('12');
    expect(control('undo')).toMatchObject({ disabled: true });
    expect(control('reset')).toMatchObject({ disabled: true });
  });

  it('restores a single inventory and follows undo across multiple owners', () => {
    enter('logs', 400);
    click('marker-1');
    enter('generals', 150);
    enter('stones', '');
    click('reset');
    expect(quantity('generals').value).toBe('2');
    expect(screen.queryByTestId('opponent')).toBeNull();
    expect(screen.queryByTestId('invalid')).toBeNull();
    click('row-0');
    expect(quantity('logs').value).toBe('400');
    click('undo');
    expect(control('player')).toMatchObject({ value: '1' });
    expect(quantity('stones').value).toBe('');
    expect(quantity('generals').value).toBe('150');
    expect(control('invalid')).toBeDefined();
  });
});

describe('Inventory summaries', () => {
  it.each([
    { item: 'generals', original: 0, limit: 9999 },
    { item: 'stones', original: 34, limit: 30000 },
  ] as const)(
    'describes the imported $item count before, during and after a localized error',
    ({ item, original, limit }) => {
      const field = quantity(item);
      expect(
        screen.getByRole('textbox', { name: en.items[item], description: 'Original ' + original }),
      ).toBe(field);
      enter(item, limit + 1);
      for (const language of ['en', 'ru', 'uk', 'cs'] as const) {
        choose('language', language);
        const catalog = dictionaries[language];
        const hint = catalog.whole
          .replace('{minimum}', '0')
          .replace('{limit}', limit.toLocaleString(language));
        const description = hint + ' ' + catalog.original + ' ' + original;
        expect(screen.getByRole('textbox', { name: catalog.items[item], description })).toBe(field);
        expect(field.value).toBe(String(limit + 1));
      }
      enter(item, limit);
      expect(
        screen.getByRole('textbox', { name: cs.items[item], description: 'Původně ' + original }),
      ).toBe(field);
      expect(control('changes').textContent).toContain(limit.toLocaleString('cs'));
      expect(field.value).toBe(String(limit));
    },
  );

  it.each([
    { count: 0, total: '22', warn: false },
    { count: 978, total: '22 → 1,000', warn: false },
    { count: 979, total: '22 → 1,001', warn: true },
    { count: '', total: '22 → Fix', warn: false },
  ])(
    'displays the correct total and capacity warning at $count generals',
    ({ count, total, warn }) => {
      enter('generals', count);
      expect(screen.getByTestId('army-total').textContent).toBe(en.total + ' ' + total);
      expect(Boolean(screen.queryByTestId('large'))).toBe(warn);
      expect(control('row-0').textContent).toContain(total.split(' → ').at(-1));
    },
  );
});
