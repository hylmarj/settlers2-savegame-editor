/** @jest-environment node */
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { download, droppedFiles, readSave } from '../../../src/files/transfer';
import { TransferError } from '../../../src/files/TransferError';
import { child, drop, folder, pickedFile, setupDownload } from './browserFixtures';

describe('reading inventory data', () => {
  it('reads the lower size boundary and preserves the exact byte order', async () => {
    const bytes = Uint8Array.from({ length: 7072 }, (_, i) => i & 255);
    const file = new File([bytes], 'TRANS900.DAT');
    const result = await readSave(file);
    expect(result).toEqual(bytes);
    expect(result.buffer).not.toBe(bytes.buffer);
  });

  it.each([0, 16, 7071, 64 * 1024 * 1024 + 1, Number.MAX_SAFE_INTEGER])(
    'rejects %i bytes before allocating an input buffer',
    async (size) => {
      const file = pickedFile('TRANS900.DAT');
      Object.defineProperty(file, 'size', { value: size });
      const read = jest.spyOn(file, 'arrayBuffer');
      await expect(readSave(file)).rejects.toMatchObject({ name: 'TransferError', code: 'size' });
      expect(read).not.toHaveBeenCalled();
    },
  );

  it('distinguishes browser failures at the upper boundary from size errors', async () => {
    const file = pickedFile('TRANS900.DAT');
    const cause = new DOMException('Access denied', 'NotReadableError');
    Object.defineProperty(file, 'size', { value: 64 * 1024 * 1024 });
    jest.spyOn(file, 'arrayBuffer').mockRejectedValue(cause);
    await expect(readSave(file)).rejects.toMatchObject({ code: 'read', cause });
  });
});

describe('drop handling', () => {
  it('snapshots ordinary files before the drop event loses access', async () => {
    const file = pickedFile('S900');
    const files = [file];
    const request = droppedFiles(drop([null, child('S900').entry], files));
    files.length = 0;
    const result = await request;
    expect(result.folder).toBe(false);
    expect(result.files[0]).toBe(file);
  });

  it.each([{ items: undefined }, { items: [{}] }])(
    'accepts files when directory access is unavailable through $items',
    async ({ items }) => {
      const data = { items, files: [pickedFile('S900')] } as unknown as DataTransfer;
      const result = await droppedFiles(data);
      expect(result.folder).toBe(false);
      expect(result.files.map((file) => file.name)).toEqual(['S900']);
    },
  );

  it('reads every page and skips unrelated files and nested backups', async () => {
    const ignored = child('large-video.mp4');
    const nested = child('TRANS903.DAT');
    const pages = folder(
      [child('TRANS900.DAT').entry, ignored.entry, folder([nested.entry])],
      [child('MAILS901.DAT').entry, child('save.zip').entry],
      [child('S902').entry],
    );
    const result = await droppedFiles(drop([pages]));
    expect(result.folder).toBe(true);
    expect(result.files.map((file) => file.name)).toEqual([
      'TRANS900.DAT',
      'MAILS901.DAT',
      'save.zip',
      'S902',
    ]);
    expect(ignored.file).not.toHaveBeenCalled();
    expect(nested.file).not.toHaveBeenCalled();
  });

  it('rejects multiple folders without attempting to merge their slots', async () => {
    await expect(droppedFiles(drop([folder(), folder()]))).rejects.toMatchObject({
      code: 'folders',
    });
  });

  it('returns an empty folder selection when the reader reaches the end immediately', async () => {
    await expect(droppedFiles(drop([folder()]))).resolves.toEqual({ folder: true, files: [] });
  });

  it.each(['reader', 'entry'])('rejects the entire selection if the %s fails', async (source) => {
    const error = new DOMException('Permission denied');
    const first = [child('TRANS901.DAT').entry];
    const page = source === 'reader' ? error : [child('TRANS900.DAT', error).entry];
    await expect(droppedFiles(drop([folder(first, page)]))).rejects.toMatchObject({
      code: 'read',
      cause: error,
    });
  });
});

describe('offline download', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
    Reflect.deleteProperty(globalThis, 'document');
  });

  it('exports only the requested view, normalizes its filename and releases the URL after dispatch', async () => {
    jest.useFakeTimers();
    const { link, append, createElement, create, revoke } = setupDownload();
    const bytes = new Uint8Array([0, 1, 2, 3]).subarray(1, 3);
    download(bytes, 'S900 (1).dat');
    bytes.fill(9);
    const blob = create.mock.calls[0]?.[0];
    if (!(blob instanceof Blob)) throw new Error('Expected the browser to receive a Blob');
    expect(blob.type).toBe('application/octet-stream');
    expect(new Uint8Array(await blob.arrayBuffer())).toEqual(new Uint8Array([1, 2]));
    expect(createElement).toHaveBeenCalledWith('a');
    expect(append).toHaveBeenCalledWith(link);
    expect(link.href).toBe('blob:test-id');
    expect(link.download).toBe('TRANS900.DAT');
    expect(link.click).toHaveBeenCalledTimes(1);
    expect(link.remove).toHaveBeenCalledTimes(1);
    expect(revoke).not.toHaveBeenCalled();
    jest.runOnlyPendingTimers();
    expect(revoke).toHaveBeenCalledWith('blob:test-id');
  });

  it.each(['MAILS900.DAT', '../TRANS900.DAT', 'TRANS900.DAT.html'])(
    'refuses a download named %s before creating any object URL',
    (name) => {
      const { create } = setupDownload();
      expect(() => download(new Uint8Array(), name)).toThrow(TransferError);
      expect(create).not.toHaveBeenCalled();
    },
  );

  it.each(['create', 'click'])(
    'cleans up acquired resources if the browser fails during %s',
    (stage) => {
      const { link, create, revoke } = setupDownload();
      const cause = new Error('Browser failure');
      /**
       * Fail at the selected browser API before any later step can run.
       * @returns Never returns because the fake browser always refuses the request.
       * @throws The same error object checked in the transfer failure.
       */
      const fail = (): never => {
        throw cause;
      };
      if (stage === 'create') create.mockImplementation(fail);
      else link.click.mockImplementation(fail);
      expect(() => download(new Uint8Array(10), 'TRANS901.DAT')).toThrow(
        expect.objectContaining({ code: 'download', cause }),
      );
      const acquired = Number(stage === 'click');
      expect(revoke).toHaveBeenCalledTimes(acquired);
      expect(link.remove).toHaveBeenCalledTimes(acquired);
    },
  );
});
