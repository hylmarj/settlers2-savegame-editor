/** @jest-environment jsdom */
import { describe, expect, it } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { TextDecoder } from 'node:util';
import { EditorDocument } from '../../../src/app/EditorDocument';
import { demoWorld } from '../../../src/app/Demo';
import { openSave } from '../../../src/core/openSave';
import { dictionaries, languages } from '../../../src/i18n/locale';
import { rttrVocabulary } from '../../fixtures/rttrVocabulary';
import { en } from '../../../src/i18n/en';
import type { MilitaryBuilding } from '../../../src/model/MilitaryBuilding';
import { Workspace } from '../../../src/ui/Workspace';
import { createSave } from '../../fixtures/createSave';
import { goldMilitaryImportFixture } from '../../fixtures/goldMilitary';
import { choose, click, control, enter } from './fixture';
import { openPosts } from './openPosts';
import type { Control } from '../../e2e/support/Control';

Object.defineProperty(globalThis, 'TextDecoder', { value: TextDecoder, configurable: true });

/** Dispatch only the selection event. Rank menus require a separate confirmation.
 * @param id - Stable control id before the edit.
 * @param value - Rank, amount or filter value to select.
 * @returns Nothing. Assertions read the newly rendered controls.
 */
function select(id: Control, value: string) {
  fireEvent.change(control(id), { target: { value } });
}

/**
 * Confirm exactly one action after choosing a rank.
 * @param id - Recruitment menu or a specific resident.
 * @param value - Rank index, or -1 to remove a soldier.
 * @returns Nothing. The new distribution is immediately available for assertions.
 */
function editSoldier(id: 'post-add' | `post-rank-${number}`, value: string) {
  select(id, value);
  click(id === 'post-add' ? 'post-add-confirm' : 'post-rank-confirm');
}

describe('Gold military import feedback', () => {
  it('distinguishes a verified empty table from a failed read', async () => {
    await openPosts('gold', createSave());
    expect(control('post-empty').textContent).toBe(en.posts.none);
    expect(control('post-results').textContent).toBe('0 / 0');
    expect(control('editor').textContent).not.toContain(en.posts.help);
    expect(screen.queryByTestId('post-diagnostic')).toBeNull();
  });

  it.each(['count', 'all'] as const)(
    'reports an unavailable list for a %s fault and keeps storage usable',
    async (fault) => {
      await openPosts('gold', goldMilitaryImportFixture(fault));
      expect(control('post-diagnostic').textContent).toBe(en.posts.unverified);
      expect(control('editor').textContent).not.toContain(en.posts.help);
      for (const id of ['post-results', 'post-empty', 'post-owner', 'post-details'])
        expect(screen.queryByTestId(id)).toBeNull();
      expect(control('mode-military').querySelector('b')).toBeNull();
      click('mode-storage');
      enter('boards', 300);
      expect(control('changes').textContent).toContain('300');
    },
  );

  it('keeps the import warning distinct from an empty filter in every language', async () => {
    await openPosts('gold', goldMilitaryImportFixture('capacity'));
    expect(control('post-results').textContent).toBe('3 / 3');
    expect(screen.queryByTestId('post-4')).toBeNull();
    expect(control('post-5')).toBeDefined();
    select('post-type', 'barracks');
    for (const language of languages) {
      choose('language', language);
      const posts = dictionaries[language].posts;
      expect(control('post-diagnostic').textContent).toBe(posts.partial);
      expect(control('post-results').textContent).toBe('0 / 3');
      expect(control('post-empty').textContent).toBe(posts.noMatch);
      expect(control('editor').textContent).not.toContain(posts.help);
    }
    click('clear-posts');
    expect(screen.queryByTestId('post-empty')).toBeNull();
    expect(control('post-results').textContent).toBe('3 / 3');
    expect(control('post-diagnostic')).toBeDefined();
  });
});

describe('Explicit garrison commands', () => {
  it.each([
    ['en', 'Previous rank', 'New rank'],
    ['cs', 'Původní hodnost', 'Nová hodnost'],
    ['ru', 'Прежнее звание', 'Новое звание'],
    ['uk', 'Попереднє звання', 'Нове звання'],
    ['de', 'Bisheriger Rang', 'Neuer Rang'],
    ['pl', 'Poprzedni stopień', 'Nowy stopień'],
    ['es', 'Rango anterior', 'Nuevo rango'],
    ['fr', 'Grade précédent', 'Nouveau grade'],
  ] as const)(
    'describes both ranks before and after confirmation in %s',
    async (language, previous, next) => {
      await openPosts('rttr');
      click('post-22');
      select('post-rank-0', '1');
      choose('language', language);
      const message = `${previous}: ${rttrVocabulary.privates.labels[language]}. ${next}: ${rttrVocabulary.corporals.labels[language]}.`;
      const description = control('post-rank-confirm').getAttribute('aria-describedby');
      expect(document.getElementById(description!)?.textContent).toBe(message);
      const status = control('post-details').querySelector('.rank-receipt')!;
      expect(status.textContent).toBe('');
      click('post-rank-confirm');
      expect(document.getElementById(description!)).toBeNull();
      expect(status.querySelector('.sr')?.textContent).toBe(message);
      expect(status.querySelector('strong')?.getAttribute('aria-hidden')).toBe('true');
      click('post-rank-undo');
      expect(status.textContent).toBe('');
    },
  );

  it.each(['gold', 'rttr'] as const)(
    'keeps unconfirmed %s selections out of history and the exported roster',
    async (edition) => {
      const save = await openPosts(edition);
      const gold = edition === 'gold';
      const id = gold ? 5 : 22;
      click(`post-${id}`);
      const before = control('post-total').textContent;
      select('post-add', '0');
      select('post-add', '1');
      expect(control('post-total').textContent).toBe(before);
      expect(screen.getByTestId<HTMLButtonElement>('undo').disabled).toBe(true);
      click('post-rank-cancel');
      expect(document.activeElement).toBe(control('post-add'));
      expect(screen.getByTestId<HTMLSelectElement>('post-add').value).toBe('-1');
      select('post-coins', '1');
      select('post-add', '4');
      choose('language', 'cs');
      expect(control('post-add-confirm').textContent).toBe('Přidat vojáka');
      click('agree');
      click('save');
      const [bytes] = save.mock.calls[0]!;
      const post = openSave(bytes).world.military!.find((item) => item.id === id);
      expect(post).toMatchObject({ coins: 1, present: gold ? 4 : 1 });
      click('post-add-confirm');
      expect(screen.queryByTestId('prepared')).toBeNull();
      click('post-rank-undo');
      expect(control('post-total').textContent).toBe(before);
      expect(document.activeElement).toBe(control('post-add'));
      expect(screen.getByTestId<HTMLSelectElement>('post-coins').value).toBe('1');
    },
  );

  it('confirms only the active row and returns focus after changing or removing a soldier', async () => {
    await openPosts('rttr');
    click('post-22');
    editSoldier('post-add', '2');
    select('post-rank-0', '3');
    select('post-rank-0', '0');
    expect(screen.queryByTestId('post-rank-confirm')).toBeNull();
    select('post-rank-0', '4');
    select('post-rank-1', '-1');
    expect(screen.getByTestId<HTMLSelectElement>('post-rank-0').value).toBe('0');
    expect(control('post-rank-confirm').textContent).toBe(en.posts.remove);
    expect(control('post-total').textContent).toBe('2 / 3');
    click('post-rank-confirm');
    expect(control('post-total').textContent).toBe('1 / 3');
    expect(document.activeElement).toBe(control('post-rank-0'));
    click('post-rank-undo');
    expect(document.activeElement).toBe(control('post-rank-1'));
    editSoldier('post-rank-0', '4');
    expect(document.activeElement).toBe(control('post-rank-1'));
    expect(screen.getByTestId<HTMLSelectElement>('post-rank-1').value).toBe('4');
    click('post-rank-undo');
    expect(document.activeElement).toBe(control('post-rank-0'));
    expect(screen.getByTestId<HTMLSelectElement>('post-rank-0').value).toBe('0');
  });

  it('hides the rank instructions when every place is taken by a protected soldier', () => {
    const post = {
      ...demoWorld().military![1]!,
      ranks: [1, 1, 1, 0, 0],
      present: 3,
      armoredRanks: [1, 1, 1, 0, 0],
    };
    const world = { ...demoWorld(), military: [post] };
    const doc = EditorDocument.fromGame(
      { edition: 'rttr', world, export: () => new Uint8Array() },
      'Protected.sav',
    );
    render(<Workspace doc={doc} controls={null} />);
    click('mode-military');
    expect(screen.getByTestId('equipped-0')).toBeDefined();
    expect(document.getElementById('rank-hint')).toBeNull();
    expect(screen.queryByTestId('post-add')).toBeNull();
    expect(screen.queryByTestId('post-rank-0')).toBeNull();
  });

  it('translates a pending command in place and discards it when switching to another post', async () => {
    await openPosts('rttr');
    select('post-rank-0', '4');
    for (const [language, expected] of [
      ['cs', 'Změnit hodnost'],
      ['de', 'Rang ändern'],
      ['es', 'Cambiar rango'],
      ['fr', 'Changer de grade'],
      ['pl', 'Zmień stopień'],
      ['ru', 'Изменить звание'],
      ['uk', 'Змінити звання'],
      ['en', 'Change rank'],
    ] as const) {
      choose('language', language);
      expect(control('post-rank-confirm').textContent).toBe(expected);
      expect(control('post-rank-cancel').textContent).toBe(dictionaries[language].cancel);
      expect(screen.getByTestId<HTMLSelectElement>('post-rank-0').value).toBe('4');
    }
    click('post-22');
    click('post-21');
    expect(screen.getByTestId<HTMLSelectElement>('post-rank-0').value).toBe('0');
    expect(screen.queryByTestId('post-rank-confirm')).toBeNull();
    expect(screen.getByTestId<HTMLButtonElement>('undo').disabled).toBe(true);
  });

  it.each(['post-add-confirm', 'post-rank-undo'] as const)(
    'rejects a stale %s when a coin command runs before the next render',
    (action) => {
      const doc = EditorDocument.demo(demoWorld());
      render(<Workspace doc={doc} controls={null} />);
      click('mode-military');
      click('post-13');
      select('post-add', '4');
      if (action === 'post-rank-undo') click('post-add-confirm');
      const before = doc.post!.present;
      const button = control(action);
      act(() => {
        doc.editPost({ coins: 3 });
        button.click();
      });
      expect(doc.post).toMatchObject({ present: before, coins: 3 });
      expect(screen.queryByTestId('post-rank-undo')).toBeNull();
      expect(screen.getByTestId<HTMLButtonElement>('post-add-confirm').disabled).toBe(true);
      click('undo');
      expect(doc.post!.coins).toBe(2);
      expect(screen.queryByTestId('post-rank-undo')).toBeNull();
      expect(screen.getByTestId<HTMLButtonElement>('post-add-confirm').disabled).toBe(true);
    },
  );
});

describe('Military workspace', () => {
  it('matches the five physical rank codes in every language, including after a promotion', async () => {
    await openPosts('rttr');
    const expected = Object.values(rttrVocabulary)
      .filter((item) => item.row >= 61 && item.row <= 65)
      .sort((a, b) => a.row - b.row);
    expect(expected).toHaveLength(5);
    for (const language of languages) {
      choose('language', language);
      const options = Array.from(control('post-rank-0').querySelectorAll('option'), (o) => [
        Number(o.value),
        o.textContent,
      ]);
      expect(options).toEqual(expected.map((item) => [item.row - 61, item.labels[language]]));
      const labels = Array.from(
        control('post-ranks').querySelectorAll('small'),
        (node) => node.textContent,
      );
      expect(labels).toEqual(expected.map((item) => item.labels[language]));
    }
    choose('language', 'fr');
    editSoldier('post-rank-0', '4');
    expect(control('changes').textContent).toContain(rttrVocabulary.generals.labels.fr);
    expect(control('changes').textContent).toContain(rttrVocabulary.privates.labels.fr);
    expect(Array.from(control('post-ranks').querySelectorAll('b'), (b) => b.textContent)).toEqual([
      '0',
      '0',
      '0',
      '0',
      '1',
    ]);
  });
  it('switches between disjoint maps and filters the list with the same query', async () => {
    await openPosts('gold');
    expect(control('post-results').textContent).toBe('4 / 4');
    expect(screen.queryByTestId('building')).toBeNull();
    expect(document.querySelector('.post-overview .caption')?.textContent).toBe(en.posts.gold);
    select('post-owner', '1');
    expect(control('post-1').textContent).toContain(en.posts.guardhouse);
    expect(control('post-results').textContent).toBe('1 / 4');
    select('post-owner', '');
    select('post-type', 'fortress');
    expect(control('marker-2').getAttribute('aria-pressed')).toBe('true');
    expect(control('post-total').textContent).toBe('7 / 9');
    expect(control('post-coins').querySelectorAll('option')).toHaveLength(7);
    select('post-type', '');
    click('filter-empty');
    expect(control('ordered-coins').textContent).toBe('1');
    click('filter-vacant');
    expect(control('post-empty').textContent).toBe(en.posts.noMatch);
    click('clear-posts');
    click('filter-blocked');
    expect(control('post-results').textContent).toBe('2 / 4');
    click('marker-5');
    expect(control('post-5').textContent).toContain(en.posts.off);
    click('mode-storage');
    expect(control('building')).toBeDefined();
  });
  it('explains Gold order cancellation and keeps the switch locked until the requests fit again', async () => {
    await openPosts('gold');
    const delivery = screen.getByTestId<HTMLInputElement>('post-delivery');
    /**
     * Read the current explanation after a render or language change.
     * @returns Visible text describing the order or the space needed to restore it.
     */
    const hint = () => control('post-orders-hint').textContent;
    expect(delivery.getAttribute('aria-describedby')).toBe(control('post-orders-hint').id);
    expect(hint()).toBe(en.posts.cancelOrders.replace('{count}', '1'));
    expect(control('post-coins').querySelectorAll('option')).toHaveLength(1);
    click('post-delivery');
    expect(hint()).toBe(en.posts.restoreOrders.replace('{count}', '1'));
    expect(control('changes').textContent).toContain(en.posts.orders + ' 1 → 0');
    expect(control('ordered-coins').textContent).toBe('0');
    select('post-coins', '1');
    expect(delivery.disabled).toBe(true);
    for (const language of languages) {
      choose('language', language);
      expect(hint()).toBe(dictionaries[language].posts.orderSpace.replace('{limit}', '0'));
      expect(delivery.checked).toBe(false);
    }
    click('undo');
    expect(delivery.disabled).toBe(false);
    click('post-delivery');
    expect(delivery.checked).toBe(true);
    expect(control('ordered-coins').textContent).toBe('1');
    expect(screen.queryByTestId('review-post-4')).toBeNull();
  });
  it('shows only the cancellable requests when a shipment is already on its way', () => {
    const post = {
      ...demoWorld().military![2]!,
      coins: 1,
      incomingCoins: 3,
      waitingCoins: 2,
    };
    const doc = EditorDocument.demo({ ...demoWorld(), military: [post] });
    render(<Workspace doc={doc} controls={null} />);
    click('mode-military');
    expect(control('post-orders-hint').textContent).toContain('(2)');
    click('post-delivery');
    expect(control('ordered-coins').textContent).toBe('1');
    expect(control('post-coins').querySelectorAll('option')).toHaveLength(4);
    select('post-coins', '3');
    expect(control('post-orders-hint').textContent).toBe(
      en.posts.orderSpace.replace('{limit}', '1'),
    );
  });
  it('commits inventory and troop changes to a single file and invalidates a stale download', async () => {
    const save = await openPosts('rttr');
    click('mode-storage');
    enter('boards', 48);
    click('mode-military');
    click('post-24');
    editSoldier('post-add', '2');
    editSoldier('post-rank-0', '1');
    select('post-coins', '3');
    click('post-delivery');
    expect(control('review-post-24').textContent).toContain(en.posts.fortress);
    click('agree');
    click('save');
    const [file, name] = save.mock.calls[0]!;
    expect(name).toBe('Garrison-edited.sav');
    const copy = openSave(file);
    expect(copy.world.military?.find((p) => p.id === 24)).toMatchObject({
      ranks: [0, 1, 1, 0, 0],
      coins: 3,
      acceptsCoins: false,
    });
    expect(copy.world.buildings.some((b) => b.stock.boards === 48)).toBe(true);
    click('confirm-saved');
    editSoldier('post-rank-1', '-1');
    expect(screen.queryByTestId('confirmed')).toBeNull();
    expect(control('post-total').textContent).toBe('1 / 9');
    click('undo');
    expect(control('confirmed')).toBeDefined();
    click('reset');
    expect(screen.queryByTestId('review-post-24')).toBeNull();
    click('undo');
    expect(control('confirmed')).toBeDefined();
  });
  it('retains the selected post while editing a filtered value and reveals it from review', async () => {
    await openPosts('rttr');
    click('filter-empty');
    select('post-coins', '1');
    expect(screen.getByText(en.posts.outside)).toBeDefined();
    click('mode-storage');
    click('review-post-21');
    await waitFor(() => expect(document.activeElement).toBe(control('post-details')));
    expect(control('post-21').getAttribute('aria-pressed')).toBe('true');
    click('filter-edited');
    expect(control('post-results').textContent).toBe('1 / 4');
    editSoldier('post-add', '3');
    expect(screen.queryByTestId('post-add')).toBeNull();
    choose('language', 'cs');
    expect(control('post-ranks').textContent).toContain('Plukovníci');
    fireEvent.click(document.querySelector('.military-atlas .skip-stock')!);
    expect(document.activeElement).toBe(control('post-details'));
  });
  it.each([
    { limit: 'capped ranks', rankLimits: [1, 0, 0, 0, 0], allow: false },
    { limit: 'building capacity alone', allow: true },
  ])('offers only legal additions under $limit', ({ allow, ...scenario }) => {
    const post = {
      ...demoWorld().military![0]!,
      reserved: 0,
      editableRanks: true,
      editableCount: true,
      ...('rankLimits' in scenario ? { rankLimits: scenario.rankLimits } : {}),
    };
    const doc = EditorDocument.demo({ ...demoWorld(), military: [post] });
    render(<Workspace doc={doc} controls={null} />);
    click('mode-military');
    expect(!!screen.queryByTestId('post-add')).toBe(allow);
    expect(control('post-details').textContent?.includes(en.posts.rankLimit)).toBe(!allow);
  });
  it('keeps the original editor reachable when no posts survive', () => {
    const doc = EditorDocument.demo({ ...demoWorld(), military: [] });
    render(<Workspace doc={doc} controls={null} />);
    click('mode-military');
    expect(control('post-empty').textContent).toBe(en.posts.none);
    click('mode-storage');
    expect(control('building')).toBeDefined();
  });
  it('shows missing information and active duty without inventing edit permissions', () => {
    const post: MilitaryBuilding = {
      id: 99,
      type: 'guardhouse',
      owner: 1,
      x: 4,
      y: 3,
      capacity: 3,
      present: null,
      reserved: null,
      coins: null,
      coinCapacity: null,
      acceptsCoins: null,
      ranks: null,
      incomingCoins: null,
      incoming: 1,
      deployed: 1,
      defenders: 1,
      armor: 1,
    };
    const world = {
      ...demoWorld(),
      military: [
        post,
        {
          ...post,
          id: 100,
          x: 5,
          present: 1,
          reserved: 0,
          ranks: [1, 0, 0, 0, 0],
          editableDelivery: true,
          acceptsCoins: true,
          editableRanks: true,
        },
      ],
    };
    const doc = EditorDocument.fromGame(
      { edition: 'rttr', world, export: () => new Uint8Array() },
      'Orders.sav',
    );
    render(<Workspace doc={doc} controls={null} />);
    click('mode-military');
    expect(control('post-99').textContent).toContain(en.posts.unknown);
    expect(control('post-details').textContent).toContain(en.posts.locked);
    expect(control('ordered-coins').textContent).toBe(en.posts.unknown);
    expect(screen.queryByTestId('post-rank-0')).toBeNull();
    act(() => doc.choosePost(100));
    expect(control('post-rank-0')).toBeDefined();
    expect(screen.queryByTestId('post-add')).toBeNull();
    expect(control('post-details').textContent).toContain(en.posts.locked);
  });
});
