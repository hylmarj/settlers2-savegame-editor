import { describe, expect, it, jest } from '@jest/globals';
import { demoWorld } from '../../../src/app/Demo';
import { EditorDocument } from '../../../src/app/EditorDocument';
import { openSave } from '../../../src/core/openSave';
import { rttrFixture } from '../../fixtures/rttr';
import { altered, expectBytes, slot } from '../core/saveAssertions';
import { captureDownloads, openDocument } from './documentFixtures';

/**
 * Open a two-player save with the first headquarters still selected on the map.
 * @param doc - Decoded Gold fixture by default, or another document for special cases.
 * @returns The same document in the stock finder with no added history entries.
 */
function finder(doc = openDocument()): EditorDocument {
  doc.findStock();
  return doc;
}

describe('Stock finder commands', () => {
  it('ends a typing gesture on entry and keeps the selected warehouse after a local undo', () => {
    const doc = openDocument();
    doc.choose(4);
    doc.edit('boards', '55');
    doc.findStock();
    doc.editRow(4, 'boards', '555');
    doc.increment(3, 'boards', 10);
    expect(doc.session.value(3, 'boards')).toBe(27);
    doc.undo();
    expect(doc.finding).toBe(true);
    expect(doc.selected.id).toBe(4);
    expect(doc.session.value(3, 'boards')).toBe(17);
    doc.undo();
    expect(doc.session.text(4, 'boards')).toBe('55');
    doc.undo();
    expect(doc.session.dirty).toBe(false);
  });

  it('preserves the finder across owner changes and reveals the other owner on undo', () => {
    const doc = finder();
    doc.selectOwner(1);
    expect(doc.finding).toBe(true);
    doc.increment(5, 'boards', 100);
    expect(doc.session.value(5, 'boards')).toBe(108);
    doc.selectOwner(0);
    expect(doc.selected.id).toBe(0);
    doc.undo();
    expect(doc.finding).toBe(false);
    expect(doc.selected).toMatchObject({ owner: 1, id: 5, type: 'harbor' });
    expect(doc.session.dirty).toBe(false);
  });

  it('discards outstanding military previews and ignores a building reset in the finder', () => {
    const doc = EditorDocument.demo(demoWorld());
    doc.edit('logs', '77');
    doc.showMilitary(true);
    const preview = doc.previewPosts(0, 'fillCoins');
    expect(preview.changed).toBeGreaterThan(0);
    doc.findStock();
    expect(doc.militaryMode).toBe(false);
    expect(doc.applyPosts(preview)).toBe(false);
    doc.reset();
    expect(doc.session.value(0, 'logs')).toBe(77);
    expect(doc.session.military.changes).toEqual([]);
  });

  it.each([
    ['edit', (doc: EditorDocument) => doc.editRow(3, 'boards', '200')],
    ['increment', (doc: EditorDocument) => doc.increment(3, 'boards', 10)],
    ['restore', (doc: EditorDocument) => doc.restoreRows([1, 3], 'boards')],
  ] as const)('rejects a stale %s after changing the player or leaving the finder', (_, run) => {
    const doc = finder();
    doc.selectOwner(1);
    doc.editRow(1, 'boards', '51');
    const changed = jest.fn();
    doc.subscribe(changed);
    expect(() => run(doc)).toThrow(RangeError);
    expect(changed).not.toHaveBeenCalled();
    expect(doc.session.value(1, 'boards')).toBe(51);
    doc.selectOwner(0);
    doc.showMilitary(false);
    expect(() => run(doc)).toThrow(RangeError);
    expect(doc.session.value(3, 'boards')).toBe(17);
    doc.undo();
    expect(doc.session.canUndo).toBe(false);
  });

  it('rejects an unavailable item without splitting the previous typing gesture', () => {
    const doc = finder();
    doc.editRow(3, 'boards', '12');
    expect(() => doc.editRow(0, 'armor', '3')).toThrow(RangeError);
    doc.editRow(3, 'boards', '123');
    doc.undo();
    expect(doc.session.dirty).toBe(false);
    expect(doc.session.canUndo).toBe(false);
  });

  it.each([
    ['boards', '', 1],
    ['boards', '1e3', 10],
    ['boards', '29901', 100],
    ['generals', '9999', 1],
    ['logs', '1', -1],
  ] as const)('preserves the draft %s = %j when adding %i is invalid', (item, text, amount) => {
    const doc = finder();
    doc.editRow(3, item, text);
    const changed = jest.fn();
    doc.subscribe(changed);
    doc.increment(3, item, amount);
    expect(changed).not.toHaveBeenCalled();
    expect(doc.session.text(3, item)).toBe(text);
    doc.undo();
    expect(doc.session.dirty).toBe(false);
    expect(doc.session.canUndo).toBe(false);
  });

  it('exports only the intended Gold slots and invalidates the pending copy after a reset', () => {
    const doc = finder();
    const send = captureDownloads();
    doc.agreed = true;
    doc.editRow(3, 'boards', '0020');
    doc.increment(3, 'boards', 10);
    doc.increment(4, 'generals', 1);
    doc.prepareDownload();
    expect(doc.prepared).toBe(true);
    expectBytes(send.mock.calls[0]![0], altered([slot(3, 2), 30], [slot(4, 114), 1]));
    doc.restoreRows([3], 'boards');
    expect(doc.prepared).toBe(false);
    expect(doc.session.value(4, 'generals')).toBe(1);
    doc.undo();
    expect(doc.session.value(3, 'boards')).toBe(30);
    doc.undo();
    expect(doc.session.value(4, 'generals')).toBe(0);
    doc.undo();
    expect(doc.session.text(3, 'boards')).toBe('0020');
  });

  it('blocks export below a harbor reservation and preserves available RttR stock on reload', () => {
    const game = openSave(rttrFixture({ packed: false }).bytes);
    const doc = finder(EditorDocument.fromGame(game, 'Island.sav'));
    const send = captureDownloads();
    doc.agreed = true;
    doc.increment(1, 'boards', 1);
    doc.editRow(3, 'boards', '1');
    expect(doc.session.value(3, 'boards')).toBeNull();
    doc.selectOwner(1);
    doc.prepareDownload();
    expect(send).not.toHaveBeenCalled();
    doc.selectOwner(0);
    doc.editRow(3, 'boards', '2');
    doc.increment(3, 'boards', 10);
    doc.prepareDownload();
    const result = openSave(send.mock.calls[0]![0]);
    expect(
      result.world.buildings.map(({ id, stock, available }) => [
        id,
        stock.boards,
        available?.boards,
      ]),
    ).toEqual([
      [1, 21, 19],
      [2, 20, 18],
      [3, 12, 10],
      [4, 20, 18],
      [5, 20, 18],
      [6, 20, 18],
    ]);
  });
});

describe('Restoring a visible stock column', () => {
  it('resets just the requested rows and restores their exact drafts in one undo', () => {
    const doc = finder();
    doc.editRow(0, 'boards', '0024');
    doc.editRow(0, 'logs', '-');
    doc.editRow(4, 'boards', '10');
    doc.editRow(3, 'boards', '');
    const read = jest.fn(() => [0, 3, 4].map((id) => doc.session.text(id, 'boards')));
    doc.subscribe(read);
    doc.restoreRows([3, 0, 3], 'boards');
    expect(read).toHaveBeenCalledTimes(1);
    expect(read).toHaveNthReturnedWith(1, ['22', '17', '10']);
    expect(doc.session.text(0, 'logs')).toBe('-');
    doc.undo();
    expect(read).toHaveBeenCalledTimes(2);
    expect(read).toHaveNthReturnedWith(2, ['0024', '', '10']);
    expect(doc.session.text(0, 'logs')).toBe('-');
    doc.undo();
    expect(doc.session.text(3, 'boards')).toBe('17');
  });

  it('leaves undo empty when the view is empty or the displayed values are unchanged', () => {
    const doc = finder();
    doc.restoreRows([], 'boards');
    doc.restoreRows([0, 3, 4], 'boards');
    expect(doc.session.canUndo).toBe(false);
  });

  it.each([
    ['missing', 2],
    ['unsupported', 3],
  ] as const)('rejects the entire restore when the last row is %s', (_, id) => {
    // Simulate a partially supported extension without changing either game codec.
    const world = demoWorld();
    const buildings = world.buildings.map((b) =>
      b.id === 0 ? { ...b, stock: { ...b.stock, armor: 9 } } : b,
    );
    const doc = finder(EditorDocument.demo({ ...world, buildings }));
    doc.editRow(0, 'armor', '42');
    expect(() => doc.restoreRows([0, id], 'armor')).toThrow(RangeError);
    expect(doc.session.value(0, 'armor')).toBe(42);
    doc.undo();
    expect(doc.session.canUndo).toBe(false);
  });
});
