import { describe, expect, it, jest } from '@jest/globals';
import { demoWorld } from '../../../src/app/Demo';
import { EditorDocument } from '../../../src/app/EditorDocument';
import { SaveError } from '../../../src/core/SaveError';
import { SaveGame } from '../../../src/core/SaveGame';
import { TransferError } from '../../../src/files/TransferError';
import { altered, expectBytes, slot } from '../core/saveAssertions';
import {
  captureDownloads,
  confirmedDocument,
  openDocument,
  readyDocument,
} from './documentFixtures';

describe('Download policy', () => {
  it('keeps example edits out of exports and discard prompts', () => {
    const doc = EditorDocument.demo(demoWorld());
    const send = captureDownloads();
    doc.edit('boards', '500');
    doc.agreed = true;
    doc.prepareDownload();
    doc.confirmSaved();
    expect(doc.isDemo).toBe(true);
    expect(doc.session.dirty).toBe(true);
    expect(doc.canExport).toBe(false);
    expect(send).not.toHaveBeenCalled();
    expect(doc.confirmed).toBe(false);
    expect(doc.unsaved).toBe(false);
  });

  it('requires both a change and an acknowledgement before handing any bytes to the browser', () => {
    const doc = openDocument();
    const send = captureDownloads();
    doc.agreed = true;
    expect(doc.canExport).toBe(false);
    doc.prepareDownload();
    doc.agreed = false;
    doc.edit('logs', '160');
    doc.prepareDownload();
    doc.confirmSaved();
    expect(doc.canExport).toBe(false);
    expect(doc.unsaved).toBe(true);
    expect(send).not.toHaveBeenCalled();
    doc.agreed = true;
    expect(doc.canExport).toBe(true);
    expect(doc.confirmed).toBe(false);
  });

  it('refuses a partial export if a hidden building contains an unfinished field', () => {
    const { doc, send } = readyDocument();
    doc.choose(5);
    doc.edit('boards', '');
    doc.selectOwner(0);
    expect(doc.canExport).toBe(false);
    doc.prepareDownload();
    expect(send).not.toHaveBeenCalled();
    expect(doc.unsaved).toBe(true);
    doc.undo();
    expect(doc.canExport).toBe(true);
  });

  it('prepares all players in one verified copy and keeps protection until explicit confirmation', () => {
    const { doc, send } = readyDocument('s901 (1).dat');
    doc.choose(5);
    doc.edit('generals', '123');
    doc.prepareDownload();
    expect(send).toHaveBeenCalledTimes(1);
    const [bytes, name] = send.mock.calls[0]!;
    expect(name).toBe('TRANS901.DAT');
    expect(doc.sourceName).toBe('s901 (1).dat');
    expectBytes(bytes, altered([slot(0, 2), 500], [slot(5, 114), 123]));
    expect(doc.prepared).toBe(true);
    expect(doc.confirmed).toBe(false);
    expect(doc.unsaved).toBe(true);
    expect(doc.canExport).toBe(true);
    doc.confirmSaved();
    expect(doc.prepared).toBe(false);
    expect(doc.confirmed).toBe(true);
    expect(doc.unsaved).toBe(false);
  });

  it('lets the user retry a silently canceled download with independent copies', () => {
    const { doc, send } = readyDocument();
    doc.prepareDownload();
    const original = send.mock.calls[0]![0];
    original.fill(0);
    doc.prepareDownload();
    expect(send).toHaveBeenCalledTimes(2);
    expectBytes(send.mock.calls[1]![0], altered([slot(0, 2), 500]));
    expect(doc.failure).toBeUndefined();
    expect(doc.prepared).toBe(true);
    expect(doc.unsaved).toBe(true);
  });

  it('does not hand unverified data to the browser and allows a retry', () => {
    const { doc, send } = readyDocument();
    jest.spyOn(SaveGame.prototype, 'export').mockImplementationOnce(() => {
      throw new SaveError('verification');
    });
    doc.prepareDownload();
    expect(doc.failure).toBe('verification');
    expect(send).not.toHaveBeenCalled();
    expect(doc.prepared).toBe(false);
    expect(doc.unsaved).toBe(true);
    doc.prepareDownload();
    expect(send).toHaveBeenCalledTimes(1);
    expect(doc.failure).toBeUndefined();
    expect(doc.prepared).toBe(true);
  });

  it.each([
    ['browser', new TransferError('download')],
    ['unexpected', new Error('Private system path')],
  ] as const)('clears stale confirmation after a synchronous %s failure', (_, error) => {
    const { doc, send } = readyDocument();
    doc.prepareDownload();
    send.mockImplementationOnce(() => {
      throw error;
    });
    const observe = jest.fn();
    doc.subscribe(observe);
    doc.prepareDownload();
    expect(observe).toHaveBeenCalledTimes(1);
    expect(doc.failure).toBe('download');
    expect(doc.prepared).toBe(false);
    doc.confirmSaved();
    expect(doc.confirmed).toBe(false);
    expect(doc.unsaved).toBe(true);
    doc.prepareDownload();
    expect(doc.failure).toBeUndefined();
    expect(doc.prepared).toBe(true);
  });

  it('removes obsolete failure feedback after an edit and preserves the previous confirmed revision', () => {
    const { doc, send } = readyDocument();
    doc.prepareDownload();
    doc.confirmSaved();
    doc.edit('logs', '300');
    send.mockImplementationOnce(() => {
      throw new TransferError('download');
    });
    doc.prepareDownload();
    expect(doc.failure).toBe('download');
    doc.undo();
    expect(doc.failure).toBeUndefined();
    expect(doc.confirmed).toBe(true);
    expect(doc.unsaved).toBe(false);
  });

  it.each([
    ['a valid edit', (doc: EditorDocument) => doc.edit('logs', '5')],
    ['an invalid field', (doc: EditorDocument) => doc.edit('boards', '')],
    ['a bulk change', (doc: EditorDocument) => doc.apply(['logs', 'boards'], 'add', '20')],
    ['a reset', (doc: EditorDocument) => doc.reset()],
    ['an undo', (doc: EditorDocument) => doc.undo()],
  ] as const)('invalidates an unconfirmed copy after %s', (_, mutate) => {
    const { doc } = readyDocument();
    doc.prepareDownload();
    mutate(doc);
    expect(doc.prepared).toBe(false);
    doc.confirmSaved();
    expect(doc.confirmed).toBe(false);
    expect(doc.unsaved).toBe(doc.session.dirty);
  });

  it('invalidates a pending copy even if a later undo restores the same quantities', () => {
    const { doc } = readyDocument();
    doc.prepareDownload();
    doc.edit('boards', '510');
    doc.undo();
    expect(doc.session.value(0, 'boards')).toBe(500);
    doc.confirmSaved();
    expect(doc.confirmed).toBe(false);
    expect(doc.unsaved).toBe(true);
  });

  it('keeps a pending copy through navigation, equivalent numeric input and rejected batches', () => {
    const { doc } = readyDocument();
    doc.prepareDownload();
    doc.edit('boards', '0500');
    doc.choose(5);
    expect(doc.apply(['logs'], 'add', '')).toBe('amount');
    expect(doc.prepared).toBe(true);
    doc.confirmSaved();
    expect(doc.confirmed).toBe(true);
  });

  it('rejects confirmation if a synchronous click listener changes inventory during dispatch', () => {
    const { doc, send } = readyDocument();
    send.mockImplementationOnce(() => doc.edit('logs', '300'));
    doc.prepareDownload();
    expect(doc.prepared).toBe(false);
    doc.confirmSaved();
    expect(doc.confirmed).toBe(false);
    expect(doc.unsaved).toBe(true);
  });

  it.each([0, 3, 5])('restores confirmed status on undo after changing record %i', (id) => {
    const doc = confirmedDocument();
    doc.choose(id);
    doc.edit('boards', '510');
    expect(doc.unsaved).toBe(true);
    expect(doc.confirmed).toBe(false);
    doc.prepareDownload();
    doc.undo();
    expect(doc.unsaved).toBe(false);
    expect(doc.confirmed).toBe(true);
    expect(doc.prepared).toBe(false);
  });

  it('keeps a confirmed copy acknowledged when requesting the same revision again', () => {
    const doc = confirmedDocument();
    doc.edit('boards', '0500');
    doc.choose(5);
    doc.prepareDownload();
    expect(doc.confirmed).toBe(true);
    expect(doc.prepared).toBe(false);
    expect(doc.unsaved).toBe(false);
  });

  it('compares against the most recent confirmation until the original inventory is restored', () => {
    const doc = confirmedDocument();
    doc.choose(3);
    doc.edit('boards', '800');
    doc.prepareDownload();
    doc.confirmSaved();
    expect(doc.confirmed).toBe(true);
    doc.undo();
    expect(doc.unsaved).toBe(true);
    doc.undo();
    expect(doc.confirmed).toBe(false);
    expect(doc.unsaved).toBe(false);
  });
});
