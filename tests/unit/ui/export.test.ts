/** @jest-environment jsdom */
import { describe, expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/preact';
import { SaveError } from '../../../src/core/SaveError';
import { SaveGame } from '../../../src/core/SaveGame';
import { TransferError } from '../../../src/files/TransferError';
import { cs } from '../../../src/i18n/cs';
import { en } from '../../../src/i18n/en';
import { altered, slot } from '../core/saveAssertions';
import {
  canLeave,
  choose,
  click,
  control,
  downloadCopy,
  enter,
  openFixture,
  pick,
  quantity,
} from './fixture';

describe('Exporting a verified copy', () => {
  it('requires a valid draft and explicit backup acknowledgement for the current file', async () => {
    const { download } = await openFixture();
    click('agree');
    expect(control('save')).toMatchObject({ disabled: true });
    enter('boards', 1234);
    expect(control('save')).toMatchObject({ disabled: false });
    click('marker-5');
    enter('generals', 10000);
    click('marker-0');
    expect(control('save')).toMatchObject({ disabled: true });
    click('undo');
    expect(control('save')).toMatchObject({ disabled: false });
    click('agree');
    expect(control('save')).toMatchObject({ disabled: true });
    // Synthetic click events can bypass native button activation checks.
    click('save');
    expect(download).not.toHaveBeenCalled();
  });

  it('prepares one canonical copy for both players and resets consent for the next file', async () => {
    const { download, confirm } = await openFixture('s900 (1).dat');
    expect(control('filename').textContent).toBe('s900 (1).dat');
    expect(control('export-name').textContent).toContain('TRANS900.DAT');
    click('row-3');
    enter('boards', 2000);
    click('row-5');
    enter('generals', 500);
    downloadCopy();
    expect(download).toHaveBeenCalledTimes(1);
    const [bytes, filename] = download.mock.calls[0]!;
    expect(filename).toBe('TRANS900.DAT');
    const expected = altered([slot(3, 2), 2000], [slot(5, 114), 500]);
    expect(bytes.byteLength).toBe(expected.byteLength);
    expect(bytes.findIndex((byte, i) => byte !== expected[i])).toBe(-1);
    expect(control('prepared').textContent).toContain(en.prepared);
    click('confirm-saved');
    expect(control('confirmed').textContent).toContain(en.saved);
    pick('file', 'S901');
    expect((await screen.findByTestId('filename')).textContent).toBe('S901');
    expect(control('export-name').textContent).toContain('TRANS901.DAT');
    expect(confirm).not.toHaveBeenCalled();
    expect(control('agree')).toMatchObject({ checked: false });
    expect(control('save')).toMatchObject({ disabled: true });
  });

  it('invalidates an unconfirmed copy after an edit even when undo restores its values', async () => {
    await openFixture();
    enter('logs', 150);
    downloadCopy();
    expect(control('prepared').textContent).toContain(en.prepared);
    enter('logs', 200);
    expect(screen.queryByTestId('confirm-saved')).toBeNull();
    click('undo');
    expect(quantity('logs').value).toBe('150');
    expect(screen.queryByTestId('prepared')).toBeNull();
    expect(screen.queryByTestId('confirmed')).toBeNull();
    expect(canLeave()).toBe(false);
  });

  it('stops before download when the codec cannot verify the output', async () => {
    const { download } = await openFixture();
    jest.spyOn(SaveGame.prototype, 'export').mockImplementationOnce(() => {
      throw new SaveError('verification');
    });
    enter('boards', 888);
    downloadCopy();
    expect(screen.getByText(en.errors.verification)).toBeDefined();
    expect(download).not.toHaveBeenCalled();
    expect(quantity('boards').value).toBe('888');
  });

  it.each([
    { kind: 'browser', error: new TransferError('download') },
    { kind: 'unexpected', error: new Error('private-path') },
  ])(
    'keeps unsaved data after $kind failures and retries from the same inventory',
    async ({ error }) => {
      const { download, confirm } = await openFixture();
      download.mockImplementationOnce(() => {
        throw error;
      });
      enter('stones', 999);
      downloadCopy();
      expect(screen.queryByTestId('prepared')).toBeNull();
      expect(screen.getByText(en.errors.download)).toBeDefined();
      choose('language', 'cs');
      expect(screen.getByText(cs.errors.download)).toBeDefined();
      pick('file', 'S901');
      expect(confirm).toHaveBeenCalledWith(cs.discard);
      expect(quantity('stones').value).toBe('999');
      click('save');
      expect(screen.queryByText(cs.errors.download)).toBeNull();
      expect(control('prepared').textContent).toContain(cs.prepared);
      expect(download).toHaveBeenCalledTimes(2);
      const game = SaveGame.open(download.mock.calls[1]![0]);
      expect(game.world.buildings[0]!.stock.stones).toBe(999);
    },
  );
});

/**
 * Dispatch the first export of a renamed file without acknowledging receipt.
 * The mocked browser does not report whether it accepted the download.
 * @returns Spies for checking retries, discard prompts and replacement reads.
 */
async function prepareCopy() {
  const io = await openFixture('TRANS901(1).DAT');
  enter('boards', 900);
  downloadCopy();
  choose('language', 'cs');
  return io;
}

describe('Confirming receipt of a copy', () => {
  it.each([
    { action: 'closing', leave: () => click('exit') },
    { action: 'replacing the file', leave: () => pick('file', 'TRANS902.DAT') },
    { action: 'opening a folder', leave: () => pick('folder', 'SAVE/TRANS902.DAT') },
  ])('keeps the pending copy when the user cancels $action', async ({ leave }) => {
    const { read, confirm } = await prepareCopy();
    leave();
    expect(confirm).toHaveBeenCalledWith(cs.discard);
    expect(read).toHaveBeenCalledTimes(1);
    expect(quantity('boards').value).toBe('900');
    expect(control('filename').textContent).toBe('TRANS901(1).DAT');
    expect(control('export-name').textContent).toBe('TRANS901.DAT');
    expect(control('prepared').textContent).toContain(cs.prepared);
    expect(canLeave()).toBe(false);
  });

  it('retries the same bytes and allows closing after explicit confirmation', async () => {
    const { confirm, download } = await prepareCopy();
    expect(control('confirm-saved').textContent).toContain(cs.confirmSaved);
    expect(control('save').textContent).toContain(cs.again);
    downloadCopy();
    expect(control('agree')).toMatchObject({ checked: true });
    expect(download).toHaveBeenCalledTimes(2);
    expect(download.mock.calls[1]).toEqual(download.mock.calls[0]);
    click('confirm-saved');
    expect(control('confirmed').textContent).toContain(cs.saved);
    expect(screen.queryByTestId('confirm-saved')).toBeNull();
    click('exit');
    expect(confirm).not.toHaveBeenCalled();
    expect(screen.queryByTestId('editor')).toBeNull();
  });

  it('requests a navigation warning until the exact revision has been confirmed', async () => {
    await openFixture();
    expect(canLeave()).toBe(true);
    enter('generals', 129);
    expect(canLeave()).toBe(false);
    downloadCopy();
    expect(canLeave()).toBe(false);
    click('confirm-saved');
    expect(canLeave()).toBe(true);
    click('marker-5');
    enter('boards', 700);
    expect(screen.queryByTestId('confirmed')).toBeNull();
    expect(canLeave()).toBe(false);
    choose('language', 'cs');
    click('undo');
    expect(control('confirmed').textContent).toContain(cs.saved);
    expect(canLeave()).toBe(true);
  });

  it('withdraws the confirmation option when a retry fails before dispatch', async () => {
    const { download } = await openFixture();
    enter('boards', 888);
    downloadCopy();
    download.mockImplementationOnce(() => {
      throw new TransferError('download');
    });
    click('save');
    expect(screen.queryByTestId('confirm-saved')).toBeNull();
    expect(screen.getByText(en.errors.download)).toBeDefined();
    expect(canLeave()).toBe(false);
    enter('boards', 889);
    expect(screen.queryByText(en.errors.download)).toBeNull();
  });
});
