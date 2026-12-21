import { describe, expect, it, jest } from '@jest/globals';
import { demoWorld } from '../../../src/app/Demo';
import { EditorDocument } from '../../../src/app/EditorDocument';
import { openDocument, readyDocument } from './documentFixtures';

describe('EditorDocument', () => {
  it('starts on the first headquarters with a separate backup acknowledgement for each file', () => {
    const doc = openDocument('TRANS901(1).DAT');
    expect(doc.sourceName).toBe('TRANS901(1).DAT');
    expect(doc.exportName).toBe('TRANS901.DAT');
    expect(doc.isDemo).toBe(false);
    expect(doc.selected).toMatchObject({ id: 0, owner: 0, type: 'hq' });
    expect(doc.index.world.buildings).toContain(doc.selected);
    doc.agreed = true;
    expect(openDocument().agreed).toBe(false);
  });

  it.each(['', 'MAILS900.DAT', '../TRANS900.DAT'])(
    'rejects an ambiguous export target %j',
    (name) => {
      expect(() => openDocument(name)).toThrow(RangeError);
    },
  );

  it('rejects an example without editable inventories', () => {
    const empty = { ...demoWorld(), buildings: [] };
    expect(() => EditorDocument.demo(empty)).toThrow(RangeError);
  });

  it('chooses the first building for a new player and remembers each later selection', () => {
    const doc = openDocument();
    doc.choose(4);
    doc.selectOwner(1);
    expect(doc.selected.id).toBe(1);
    doc.choose(5);
    doc.selectOwner(0);
    expect(doc.selected.id).toBe(4);
    doc.selectOwner(1);
    expect(doc.selected.id).toBe(5);
  });

  it.each(['choose', 'selectOwner'] as const)(
    'rejects stale targets in %s without splitting a gesture or notifying the view',
    (method) => {
      const doc = openDocument();
      doc.edit('boards', '50');
      const listener = jest.fn();
      doc.subscribe(listener);
      expect(() => doc[method](2)).toThrow(RangeError);
      expect(listener).not.toHaveBeenCalled();
      expect(doc.selected.id).toBe(0);
      doc.edit('boards', '500');
      doc.undo();
      expect(doc.session.dirty).toBe(false);
    },
  );

  it('ends a typing gesture when navigating away and back to the same field', () => {
    const doc = openDocument();
    doc.edit('boards', '50');
    doc.selectOwner(1);
    doc.selectOwner(0);
    doc.edit('boards', '500');
    doc.undo();
    expect(doc.session.text(0, 'boards')).toBe('50');
  });

  it.each([0, 3, 5])('returns to storage record %i when undoing from another player', (id) => {
    const doc = openDocument();
    doc.choose(id);
    doc.edit('boards', '500');
    doc.selectOwner(1 - doc.selected.owner);
    doc.undo();
    expect(doc.selected.id).toBe(id);
    expect(doc.session.dirty).toBe(false);
  });

  it('leaves the second building untouched when its logs match the last edit elsewhere', () => {
    const doc = openDocument();
    doc.edit('logs', '4');
    doc.choose(3);
    expect(doc.session.value(3, 'logs')).toBe(4);
    doc.undo();
    expect(doc.selected.id).toBe(0);
    expect(doc.session.value(0, 'logs')).toBe(12);
    expect(doc.session.value(3, 'logs')).toBe(4);
    expect(doc.session.entries).toEqual([]);
  });

  it('keeps the active warehouse when undo has no history', () => {
    const doc = openDocument();
    doc.choose(4);
    doc.undo();
    expect(doc.selected.id).toBe(4);
  });

  it('applies and resets the active inventory without touching another player', () => {
    const doc = openDocument();
    doc.edit('logs', '100');
    doc.choose(5);
    expect(doc.apply(['logs', 'boards'], 'add', '10')).toBeNull();
    expect(doc.session.value(5, 'logs')).toBe(12);
    expect(doc.session.value(5, 'boards')).toBe(18);
    doc.reset();
    expect(doc.session.entries).toEqual([{ id: 0, item: 'logs', before: 12, value: 100 }]);
    doc.undo();
    expect(doc.session.entriesFor(5)).toHaveLength(2);
    doc.undo();
    expect(doc.session.entriesFor(5)).toEqual([]);
    expect(doc.session.value(0, 'logs')).toBe(100);
  });

  it('publishes the fully updated selection and inventory together on undo', () => {
    const doc = openDocument();
    doc.edit('boards', '500');
    doc.choose(5);
    const observe = jest.fn(() => [doc.selected.id, doc.session.value(0, 'boards')]);
    doc.subscribe(observe);
    doc.undo();
    expect(observe).toHaveBeenCalledTimes(1);
    expect(observe).toHaveReturnedWith([0, 22]);
  });

  it.each([
    ['edit', (doc: EditorDocument) => doc.edit('logs', '5')],
    ['commit', (doc: EditorDocument) => doc.commit()],
    ['choose', (doc: EditorDocument) => doc.choose(5)],
    ['selectOwner', (doc: EditorDocument) => doc.selectOwner(1)],
    ['undo', (doc: EditorDocument) => doc.undo()],
    ['reset', (doc: EditorDocument) => doc.reset()],
    ['apply', (doc: EditorDocument) => doc.apply(['logs'], 'add', '1')],
    ['rejected batch', (doc: EditorDocument) => doc.apply(['boards'], 'add', '')],
    [
      'backup',
      (doc: EditorDocument) => {
        doc.agreed = false;
      },
    ],
    ['prepareDownload', (doc: EditorDocument) => doc.prepareDownload()],
    ['confirmSaved', (doc: EditorDocument) => doc.confirmSaved()],
  ] as const)('notifies subscribers once for %s and honors disposal', (_, run) => {
    const { doc } = readyDocument();
    const first = jest.fn();
    const second = jest.fn();
    const stop = doc.subscribe(first);
    doc.subscribe(second);
    run(doc);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
    stop();
    stop();
    doc.commit();
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(2);
  });

  it('defers listeners added during a notification until the next command', () => {
    const doc = openDocument();
    const lateListener = jest.fn();
    doc.subscribe(() => doc.subscribe(lateListener));
    doc.choose(5);
    expect(lateListener).not.toHaveBeenCalled();
    doc.commit();
    expect(lateListener).toHaveBeenCalledTimes(1);
  });
});
