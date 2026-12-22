import { expect, it } from '@jest/globals';
import { confirmedDocument } from './documentFixtures';

/**
 * A receipt belongs to a particular set of export addresses and values.
 * Move a single quantity across buildings, owners or fields, then undo
 * both actions to recover the exact copy the user originally confirmed.
 */
it.each([
  { id: 3, item: 'boards', destination: 'a warehouse of the same player' },
  { id: 5, item: 'boards', destination: 'an opposing harbor' },
  { id: 0, item: 'logs', destination: 'a different field at headquarters' },
] as const)(
  'requires fresh confirmation when the same count is applied to $destination',
  ({ id, item }) => {
    const doc = confirmedDocument();
    const headquarters = [{ id: 0, item: 'boards', value: 500 }];
    expect(doc.session.entries).toMatchObject(headquarters);
    expect(doc.confirmed).toBe(true);
    doc.reset();
    expect(doc.session.dirty).toBe(false);

    // Keep the new quantity identical so only the address distinguishes the exports.
    doc.choose(id);
    doc.edit(item, '500');
    expect(doc.session.entries).toMatchObject([{ id, item, value: 500 }]);
    expect(doc.confirmed).toBe(false);
    expect(doc.unsaved).toBe(true);

    doc.prepareDownload();
    expect(doc.prepared).toBe(true);
    expect(doc.unsaved).toBe(true);
    doc.undo();
    expect(doc.prepared).toBe(false);
    expect(doc.session.dirty).toBe(false);

    // A late acknowledgement of the discarded copy must not replace the first receipt.
    doc.confirmSaved();
    expect(doc.confirmed).toBe(false);
    doc.undo();
    expect(doc.session.entries).toMatchObject(headquarters);
    expect(doc.confirmed).toBe(true);
    expect(doc.unsaved).toBe(false);
  },
);
