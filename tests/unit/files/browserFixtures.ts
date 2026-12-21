import { jest } from '@jest/globals';

/**
 * Create a small, deterministic file handle for metadata-only tests.
 * @param path - Basename or path from a directory picker.
 * @returns File retaining a browser-style relative path when supplied.
 */
export function pickedFile(path: string): File {
  const name = path.split(/[\\/]/).at(-1) ?? path;
  const file = new File([], name, { lastModified: 1 });
  if (name !== path) Object.defineProperty(file, 'webkitRelativePath', { value: path });
  return file;
}

/**
 * Construct the subset of a drop payload available synchronously in a listener.
 * @param entries - Browser entry handles, or null for a non-file item.
 * @param files - Mutable list shared with the caller to simulate expiring drag data.
 * @returns A synthetic payload that keeps the caller's file array by reference.
 */
export function drop(entries: (FileSystemEntry | null)[], files: File[] = []): DataTransfer {
  const items = entries.map((entry) => ({ webkitGetAsEntry: () => entry }));
  return { files, items } as unknown as DataTransfer;
}

/**
 * Wrap a file in a callback API. The spy distinguishes ignored children
 * from entries that were opened and filtered afterwards.
 * @param name - Direct child name.
 * @param failure - Optional access error injected by the fake filesystem.
 * @returns A file entry and its inspectable callback.
 */
export function child(name: string, failure?: DOMException) {
  const file = jest.fn<FileSystemFileEntry['file']>((resolve, reject) => {
    if (failure) reject?.(failure);
    else resolve(pickedFile(name));
  });
  const entry = { name, file, isFile: true, isDirectory: false } as unknown as FileSystemFileEntry;
  return { entry, file };
}

/**
 * Emulate paginated directory reads without a platform filesystem.
 * @param pages - Batches or an error to return to the sequential reader.
 * @returns Directory handle whose reader eventually returns an empty page.
 */
export function folder(...pages: (FileSystemEntry[] | DOMException)[]): FileSystemDirectoryEntry {
  const reader: FileSystemDirectoryReader = {
    /**
     * Simulate one callback per browser directory page, including end of input.
     * @param resolve - Accept the next batch of directory entries.
     * @param reject - Report the failure associated with this page, if any.
     * @returns Nothing. The caller observes the result through its callbacks.
     */
    readEntries(resolve, reject) {
      const page = pages.shift() ?? [];
      if (page instanceof DOMException) reject?.(page);
      else resolve(page);
    },
  };
  return {
    name: 'SAVE',
    isDirectory: true,
    isFile: false,
    createReader: () => reader,
  } as unknown as FileSystemDirectoryEntry;
}

/**
 * Install a minimal document for a single Node download test.
 * Only link creation, insertion, dispatch and removal are exercised.
 * @returns The mock link and DOM and URL spies. Inspect the first create call for its Blob.
 */
export function setupDownload() {
  const link = { download: '', href: '', click: jest.fn<() => void>(), remove: jest.fn() };
  const append = jest.fn();
  const createElement = jest.fn((_tag: string) => link);
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { createElement, body: { append } },
  });
  const create = jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test-id');
  const revoke = jest.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
  return { link, append, createElement, create, revoke };
}
