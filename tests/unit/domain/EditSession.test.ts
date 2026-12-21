import { describe, expect, it, jest } from '@jest/globals';
import { EditSession } from '../../../src/domain/EditSession';
import { goods, itemIds, ranks } from '../../../src/model/items';
import { building, sessionFor, snapshot, typeText } from './fixtures';

describe('EditSession', () => {
  it('starts with an empty review and no undo actions', () => {
    const session = sessionFor();
    expect(session.dirty).toBe(false);
    expect(session.canUndo).toBe(false);
    expect(session.entries).toEqual([]);
    expect(session.changes()).toEqual([]);
    expect(session.undo()).toBeUndefined();
  });

  it('rejects two buildings claiming the same inventory', () => {
    expect(() => new EditSession([building(4), building(4)])).toThrow(RangeError);
  });

  it('isolates revisions from later mutations of the source inventory', () => {
    const source = building(0);
    const session = new EditSession([source]);
    Object.assign(source.stock, { boards: 55 });
    session.edit(0, 'boards', '100');
    expect(session.entries).toEqual([{ id: 0, item: 'boards', before: 22, value: 100 }]);
    session.reset(0);
    expect(session.text(0, 'boards')).toBe('22');
    expect(source.stock.boards).toBe(55);
  });

  it.each([1, 30, -1, 7.5, Number.NaN])(
    'rejects a missing record %s without changing another owner',
    (id) => {
      const session = sessionFor();
      const before = snapshot(session);
      expect(() => session.edit(id, 'logs', '10')).toThrow(RangeError);
      expect(() => session.entriesFor(id)).toThrow(RangeError);
      expect(() => session.preview(id, goods, 'set', '1')).toThrow(RangeError);
      expect(() => session.apply(id, goods, 'set', '1')).toThrow(RangeError);
      expect(() => session.reset(id)).toThrow(RangeError);
      expect(() => session.text(id, 'logs')).toThrow(RangeError);
      expect(snapshot(session)).toEqual(before);
    },
  );

  it.each([
    { item: 'generals', maximum: 9999 },
    { item: 'boards', maximum: 30000 },
  ] as const)('enforces the editing ceiling for $item', ({ item, maximum }) => {
    const session = sessionFor();
    session.edit(0, item, String(maximum));
    expect(session.changes()).toEqual([{ id: 0, item, value: maximum }]);
    session.edit(0, item, String(maximum + 1));
    expect(session.entries[0]?.value).toBeNull();
    expect(() => session.changes()).toThrow(RangeError);
  });

  it('preserves imported quantities above the ordinary editing ceilings', () => {
    const session = sessionFor({ generals: 47000, coal: 65535 });
    expect(session.dirty).toBe(false);
    session.edit(0, 'generals', '46000');
    expect(() => session.changes()).toThrow(RangeError);
    session.edit(0, 'generals', '47000');
    session.edit(0, 'bread', '7');
    expect(session.changes()).toEqual([{ id: 0, item: 'bread', value: 7 }]);
    session.reset(0);
    expect(session.text(0, 'coal')).toBe('65535');
    expect(session.text(0, 'generals')).toBe('47000');
  });

  it('retains the exact spelling of an equivalent count without marking the file dirty', () => {
    const session = sessionFor();
    const initial = session.fingerprint();
    session.edit(0, 'boards', '00022');
    expect(session.text(0, 'boards')).toBe('00022');
    expect(session.fingerprint()).toBe(initial);
    expect(session.changes()).toEqual([]);
    expect(session.dirty).toBe(false);
  });

  it('prevents partial export while an unselected warehouse has an incomplete field', () => {
    const session = sessionFor();
    session.edit(7, 'boards', '');
    session.edit(0, 'logs', '13');
    expect(session.dirty).toBe(true);
    expect(session.text(7, 'boards')).toBe('');
    expect(session.entries).toEqual([
      { id: 0, item: 'logs', before: 0, value: 13 },
      { id: 7, item: 'boards', before: 10, value: null },
    ]);
    expect(() => session.changes()).toThrow(RangeError);
    session.edit(7, 'boards', '10');
    expect(session.changes()).toEqual([{ id: 0, item: 'logs', value: 13 }]);
  });

  it('uses building and catalog order for review regardless of edit order', () => {
    const session = sessionFor();
    session.edit(7, 'boards', '1');
    session.edit(0, 'generals', '3');
    session.edit(0, 'stones', '2');
    expect(session.changes()).toEqual([
      { id: 0, item: 'stones', value: 2 },
      { id: 0, item: 'generals', value: 3 },
      { id: 7, item: 'boards', value: 1 },
    ]);
  });

  it('caches the immutable review for one revision and refreshes it after edits', () => {
    const session = sessionFor();
    const before = session.entries;
    expect(Object.isFrozen(before)).toBe(true);
    expect(session.entries).toBe(before);
    session.edit(7, 'stones', '9');
    expect(session.entries).not.toBe(before);
    expect(Object.isFrozen(session.entries[0])).toBe(true);
  });

  it('keeps the review identity of each draft across unrelated edits and undo', () => {
    const session = sessionFor();
    const home = session.entriesFor(0);
    const enemy = session.entriesFor(7);
    expect(Object.isFrozen(home)).toBe(true);
    expect(home).not.toBe(enemy);
    session.edit(0, 'boards', '67');
    const changed = session.entriesFor(0);
    session.edit(7, 'logs', '');
    expect(session.entriesFor(0)).toBe(changed);
    expect(changed).toEqual([{ id: 0, item: 'boards', before: 22, value: 67 }]);
    expect(session.entriesFor(7)).toEqual([{ id: 7, item: 'logs', before: 0, value: null }]);
    session.undo();
    expect(session.entriesFor(7)).toBe(enemy);
    session.undo();
    expect(session.entriesFor(0)).toBe(home);
  });

  it('reads invalid text for the fingerprint only once per revision', () => {
    const session = sessionFor();
    const reads = jest.spyOn(session, 'text');
    session.edit(0, 'boards', '-');
    const original = session.fingerprint();
    session.commit();
    session.edit(0, 'boards', '-');
    session.preview(7, ranks, 'set', '100');
    expect(session.fingerprint()).toBe(original);
    expect(reads).toHaveBeenCalledTimes(1);
    session.apply(7, ranks, 'set', '100');
    expect(session.fingerprint()).not.toBe(original);
    expect(reads).toHaveBeenCalledTimes(2);
    session.undo();
    expect(session.fingerprint()).toBe(original);
    expect(reads).toHaveBeenCalledTimes(3);
    session.reset(0);
    expect(session.fingerprint()).toBe(sessionFor().fingerprint());
  });

  it('identifies identical exports despite different input order and leading zeros', () => {
    const first = sessionFor();
    const second = sessionFor();
    first.edit(7, 'fish', '108');
    first.edit(0, 'iron', '9');
    second.edit(0, 'iron', '009');
    second.edit(7, 'fish', '00108');
    expect(first.fingerprint()).toBe(second.fingerprint());
    first.edit(0, 'iron', '9x');
    const incomplete = first.fingerprint();
    first.edit(0, 'iron', '9y');
    expect(first.fingerprint()).not.toBe(incomplete);
    expect(first.fingerprint()).not.toBe(second.fingerprint());
  });

  it('groups keystrokes into one undo step even if the input is still focused', () => {
    const session = sessionFor();
    typeText(session, 7, 'boards', '1967');
    expect(session.canUndo).toBe(true);
    expect(session.undo()).toBe(7);
    expect(session.text(7, 'boards')).toBe('10');
    expect(session.canUndo).toBe(false);
    expect(session.dirty).toBe(false);
  });

  it('starts a new gesture after a commit on the same field', () => {
    const session = sessionFor();
    typeText(session, 0, 'boards', '1');
    session.commit();
    session.commit();
    typeText(session, 0, 'boards', '17');
    session.commit();
    expect(session.undo()).toBe(0);
    expect(session.text(0, 'boards')).toBe('1');
    expect(session.undo()).toBe(0);
    expect(session.text(0, 'boards')).toBe('22');
    expect(session.undo()).toBeUndefined();
  });

  it('drops a gesture that returns to the exact starting text', () => {
    const session = sessionFor();
    session.edit(7, 'coal', '3');
    typeText(session, 0, 'boards', '22');
    session.commit();
    expect(session.undo()).toBe(7);
    expect(session.dirty).toBe(false);
    expect(session.canUndo).toBe(false);
  });

  it('undoes edits in chronological order across owners and adjacent fields', () => {
    const session = sessionFor();
    session.edit(0, 'boards', '100');
    session.edit(7, 'boards', '200');
    session.edit(7, 'generals', '15');
    expect(session.undo()).toBe(7);
    expect(session.text(7, 'generals')).toBe('0');
    expect(session.undo()).toBe(7);
    expect(session.text(7, 'boards')).toBe('10');
    expect(session.text(0, 'boards')).toBe('100');
    expect(session.undo()).toBe(0);
    expect(session.dirty).toBe(false);
  });

  it('restores a single building and undoes the reset without touching another owner', () => {
    const session = sessionFor();
    session.apply(0, ranks, 'set', '501');
    session.edit(0, 'rods', '-');
    session.edit(7, 'ham', '23');
    const before = snapshot(session);
    session.reset(0);
    expect(session.changes()).toEqual([{ id: 7, item: 'ham', value: 23 }]);
    session.reset(0);
    expect(session.undo()).toBe(0);
    expect(snapshot(session)).toEqual(before);
  });

  it('limits committed history to the most recent hundred gestures', () => {
    const session = sessionFor();
    for (let count = 1; count <= 105; count += 1) {
      session.edit(0, 'logs', String(count));
      session.commit();
    }
    for (let i = 0; i < 100; i += 1) expect(session.undo()).toBe(0);
    expect(session.text(0, 'logs')).toBe('5');
    expect(session.undo()).toBeUndefined();
    session.reset(0);
    expect(session.dirty).toBe(false);
  });

  it('replays a mixed edit sequence backwards without losing any revision', () => {
    const session = sessionFor();
    const revisions: ReturnType<typeof snapshot>[] = [];
    for (const [index, item] of itemIds.entries()) {
      const ownerRecord = index % 2 === 0 ? 0 : 7;
      revisions.push(snapshot(session));
      typeText(session, ownerRecord, item, String(200 + index));
      session.commit();
      revisions.push(snapshot(session));
      expect(session.apply(ownerRecord, [item], 'add', '1')).toBeNull();
    }

    expect(session.changes()).toHaveLength(itemIds.length);
    for (const revision of revisions.reverse()) {
      session.undo();
      expect(snapshot(session)).toEqual(revision);
    }
  });
});
