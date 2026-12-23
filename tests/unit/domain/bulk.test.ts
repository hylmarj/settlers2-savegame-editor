import { describe, expect, it } from '@jest/globals';
import { EditSession } from '../../../src/domain/EditSession';
import type { SessionView } from '../../../src/domain/SessionView';
import { groups } from '../../../src/model/groups';
import { goods, itemIds, ranks } from '../../../src/model/items';
import { building, sessionFor, snapshot } from './fixtures';

/**
 * Give one HQ overlapping reservations and two ranks with armored soldiers.
 * @returns A session with a second, unrestricted building to check isolation.
 */
function reservedSession(): EditSession {
  const hq = building(0, { logs: 8, generals: 10 });
  const minimum = { logs: 1, boards: 2, stones: 2, privates: 3, generals: 5 };
  return new EditSession([{ ...hq, minimum }, building(7)]);
}

describe('Bulk reservations', () => {
  it.each([
    { items: ['logs', 'boards'], item: 'boards', minimum: 2 },
    { items: ['boards', 'logs', 'boards'], item: 'boards', minimum: 2 },
    { items: ['stones', 'boards'], item: 'boards', minimum: 2 },
    { items: ['boards', 'stones'], item: 'boards', minimum: 2 },
    { items: ['privates', 'generals'], item: 'generals', minimum: 5 },
  ] as const)(
    'reports the strictest floor for $items and accepts it in one undo step',
    ({ items, item, minimum }) => {
      const session = reservedSession();
      const before = snapshot(session);
      expect(session.minimumAmount(0, items, 'set')).toBe(minimum);
      expect(session.minimumAmount(7, items, 'set')).toBe(0);
      const rejection = { kind: 'minimum', item, minimum };
      for (const amount of ['0', String(minimum - 1)]) {
        expect(session.preview(0, items, 'set', amount)).toEqual(rejection);
        expect(session.apply(0, items, 'set', amount)).toEqual(rejection);
        expect(snapshot(session)).toEqual(before);
      }

      expect(session.apply(0, items, 'set', String(minimum))).toBeNull();
      for (const key of items) expect(session.value(0, key)).toBe(minimum);
      expect(session.undo()).toBe(0);
      expect(snapshot(session)).toEqual(before);
    },
  );

  it('allows an increment below every selected replacement minimum', () => {
    const session = reservedSession();
    const items = ['boards', 'generals'] as const;
    expect(session.minimumAmount(0, items, 'add')).toBe(0);
    expect(session.apply(0, items, 'add', '1')).toBeNull();
    expect(session.value(0, 'boards')).toBe(23);
    expect(session.value(0, 'generals')).toBe(11);
  });
});

describe('EditSession.apply', () => {
  it.each([
    { group: 'goods', selected: goods, count: 30000 },
    { group: 'soldiers', selected: ranks, count: 9999 },
    { group: 'both groups', selected: itemIds, count: 8000 },
  ])(
    'sets all of $group in one building and records exactly one undo step',
    ({ selected, count }) => {
      const session = sessionFor();
      const before = snapshot(session);
      expect(session.apply(7, selected, 'set', String(count))).toBeNull();
      expect(session.changes()).toEqual(selected.map((item) => ({ id: 7, item, value: count })));
      expect(session.undo()).toBe(7);
      expect(snapshot(session)).toEqual(before);
    },
  );

  it.each([
    { item: 'boards', initial: 29999, result: 30000 },
    { item: 'generals', initial: 9998, result: 9999 },
  ] as const)('allows addition up to the exact ceiling for $item', ({ item, initial, result }) => {
    const session = sessionFor({ [item]: initial });
    expect(session.apply(0, [item], 'add', '1')).toBeNull();
    expect(session.changes()).toEqual([{ id: 0, item, value: result }]);
    expect(session.apply(0, [item], 'add', '1')).toBe('overflow');
    expect(session.undo()).toBe(0);
    expect(session.dirty).toBe(false);
  });

  it.each([
    { items: ['logs', 'boards'], amount: '29999', error: 'overflow' },
    { items: ['logs', 'generals'], amount: '10000', error: 'amount' },
    { items: ['generals', 'logs'], amount: '10000', error: 'amount' },
    { items: ['logs'], amount: '30001', error: 'amount' },
    { items: ['logs', 'iron'], amount: '8', error: 'invalid' },
    { items: ['boards'], amount: '-1', error: 'amount' },
    { items: ['boards'], amount: '', error: 'amount' },
    { items: [], amount: '5', error: 'invalid' },
  ] as const)(
    'rejects $amount for $items as $error without altering the pending gesture',
    ({ items, amount, error }) => {
      const session = sessionFor();
      session.edit(0, 'iron', '-');
      const before = snapshot(session);
      expect(session.preview(0, items, 'add', amount)).toBe(error);
      expect(snapshot(session)).toEqual(before);
      expect(session.apply(0, items, 'add', amount)).toBe(error);
      expect(snapshot(session)).toEqual(before);
      session.edit(0, 'iron', '1');
      expect(session.undo()).toBe(0);
      expect(session.canUndo).toBe(false);
      expect(session.dirty).toBe(false);
    },
  );

  it('uses the current draft once for each distinct selected item', () => {
    const session = sessionFor();
    session.edit(0, 'boards', '100');
    const items = ['boards', 'logs', 'boards'] as const;
    expect(session.preview(0, items, 'add', '00004')).toEqual({
      count: 2,
      amount: 4,
      before: 100,
      after: 108,
    });
    expect(session.apply(0, items, 'add', '00004')).toBeNull();
    expect(session.entries).toEqual([
      { id: 0, item: 'logs', before: 0, value: 4 },
      { id: 0, item: 'boards', before: 22, value: 104 },
    ]);
    expect(session.undo()).toBe(0);
    expect(session.text(0, 'boards')).toBe('100');
    expect(session.undo()).toBe(0);
    expect(session.text(0, 'boards')).toBe('22');
  });

  it('permits a replacement to repair invalid entries in the selected group', () => {
    const session = sessionFor();
    session.edit(7, 'privates', '');
    session.edit(7, 'generals', '99999');
    const before = snapshot(session);
    expect(session.preview(7, ranks, 'set', '3')).toEqual({
      count: 5,
      amount: 3,
      before: null,
      after: 15,
    });
    expect(snapshot(session)).toEqual(before);
    expect(session.apply(7, ranks, 'set', '3')).toBeNull();
    expect(session.changes()).toHaveLength(ranks.length);
    expect(session.undo()).toBe(7);
    expect(snapshot(session)).toEqual(before);
  });

  it('does not silently repair an invalid entry outside the selected group', () => {
    const session = sessionFor();
    session.edit(0, 'privates', 'x');
    expect(session.apply(0, goods, 'set', '8')).toBeNull();
    expect(session.text(0, 'privates')).toBe('x');
    expect(() => session.changes()).toThrow(RangeError);
  });

  it('leaves no undo step for unchanged operations', () => {
    const session = sessionFor({ generals: 42000 });
    const before = snapshot(session);
    expect(session.apply(0, ['boards'], 'set', '22')).toBeNull();
    expect(session.apply(0, itemIds, 'add', '0')).toBeNull();
    expect(session.apply(0, ['generals'], 'add', '1')).toBe('overflow');
    session.reset(0);
    expect(snapshot(session)).toEqual(before);
  });

  it('counts the selected fields but preserves their text and undo history when adding zero', () => {
    const session = sessionFor();
    session.edit(0, 'boards', '00024');
    session.commit();
    const revision = session.entriesFor(0);
    expect(session.preview(0, groups.building, 'add', '00')).toEqual({
      count: 3,
      amount: 0,
      before: 58,
      after: 58,
    });
    expect(session.apply(0, groups.building, 'add', '00')).toBeNull();
    expect(session.text(0, 'boards')).toBe('00024');
    expect(session.entriesFor(0)).toBe(revision);
    expect(session.undo()).toBe(0);
    expect(session.text(0, 'boards')).toBe('22');
    expect(session.canUndo).toBe(false);
  });
});

describe('EditSession.preview', () => {
  it.each([
    { group: 'all', mode: 'set', count: 31, amount: 30000, before: 56, after: 930000 },
    { group: 'army', mode: 'add', count: 5, amount: 10, before: 24, after: 74 },
    { group: 'building', mode: 'set', count: 3, amount: 22, before: 56, after: 66 },
    { group: 'food', mode: 'add', count: 8, amount: 3, before: 0, after: 24 },
    { group: 'mining', mode: 'set', count: 5, amount: 6, before: 0, after: 30 },
    { group: 'tools', mode: 'add', count: 12, amount: 1, before: 0, after: 12 },
    { group: 'equipment', mode: 'set', count: 3, amount: 0, before: 0, after: 0 },
  ] as const)(
    'predicts the selected $group total before $mode',
    ({ group, mode, amount, ...totals }) => {
      const session = sessionFor();
      const view: SessionView = session;
      const items = groups[group];
      const initial = snapshot(session);
      expect(view.preview(0, items, mode, String(amount))).toEqual({ amount, ...totals });
      expect(snapshot(session)).toEqual(initial);
      expect(session.apply(0, items, mode, String(amount))).toBeNull();
      const quantities = Array.from(items, (item) => Number(view.text(0, item)));
      expect(quantities.reduce((total, value) => total + value, 0)).toBe(totals.after);
    },
  );

  it('keeps an active typing gesture open after previewing a repair', () => {
    const session = sessionFor();
    session.edit(0, 'boards', '');
    expect(session.preview(0, groups.building, 'set', '8')).toEqual({
      count: 3,
      before: null,
      after: 24,
      amount: 8,
    });
    session.edit(0, 'boards', '75');
    session.undo();
    expect(session.dirty).toBe(false);
    expect(session.canUndo).toBe(false);
  });

  it('isolates the selected building and fields from unrelated invalid counts', () => {
    const session = sessionFor();
    session.edit(0, 'boards', '');
    session.edit(7, 'generals', '-');
    expect(session.preview(7, groups.building, 'add', '2')).toEqual({
      count: 3,
      before: 44,
      after: 50,
      amount: 2,
    });
  });

  it('preserves imported quantities above the editing ceiling on addition of zero', () => {
    const session = sessionFor({ generals: 65535 });
    expect(session.preview(0, ranks, 'add', '0')).toEqual({
      count: 5,
      before: 65559,
      after: 65559,
      amount: 0,
    });
    expect(session.preview(0, ranks, 'add', '1')).toBe('overflow');
    expect(session.preview(0, ranks, 'set', '65535')).toBe('amount');
  });
});
