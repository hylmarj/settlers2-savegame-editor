import type { FileDrop } from './FileDrop';
import { canonicalName, relevantName, savName } from './selection';
import { TransferError } from './TransferError';

// Preserve the 1.0 preflight cutoff (22 + 50 * 141 bytes) to reject tiny
// inputs before allocation. These numbers are historical. The decoder reads
// the actual 34-byte table descriptors and determines their capacities.
const minimumSize = 7072;
// Bound memory before allocating an ArrayBuffer for an accidentally selected large file.
const maximumSize = 64 * 1024 * 1024;
const releaseDelayMs = 60_000;

/**
 * Read one inventory into an independent byte array. The decoder owns format
 * validation, while this function handles file size and browser I/O only.
 * @param file - Candidate chosen for inspection.
 * @returns All bytes of the original file in their original order.
 * @throws TransferError for unsupported sizes or failed browser reads.
 * @example const bytes = await readSave(file);
 */
export async function readSave(file: File): Promise<Uint8Array> {
  if (file.size < (savName(file.name) === file.name ? 32 : minimumSize) || file.size > maximumSize)
    throw new TransferError('size');
  try {
    return new Uint8Array(await file.arrayBuffer());
  } catch (cause) {
    throw new TransferError('read', cause);
  }
}

/**
 * Capture directory entries synchronously while the drag data store is readable.
 * Browsers without the entry API can still supply an ordinary FileList.
 * @param data - Live data transfer from a drop event.
 * @returns Top-level directory handles in drop order.
 */
function directories(data: DataTransfer): FileSystemDirectoryEntry[] {
  return Array.from(data.items ?? [], (item) => item.webkitGetAsEntry?.()).filter(
    (entry): entry is FileSystemDirectoryEntry => Boolean(entry?.isDirectory),
  );
}

/**
 * Resolve a single entry to its browser file handle. No file bytes are read.
 * @param entry - A direct child that matched the selection naming rules.
 * @returns The file handle supplied by the browser.
 */
function resolveFile(entry: FileSystemFileEntry): Promise<File> {
  return new Promise((resolve, reject) => entry.file(resolve, reject));
}

/**
 * Drain a paginated directory reader. Only an empty batch indicates the end,
 * and subdirectories are deliberately ignored to avoid mixing backup saves.
 * @param directory - A dropped SAVE directory.
 * @returns Relevant direct files, preserving browser order across batches.
 */
async function listDirectory(directory: FileSystemDirectoryEntry): Promise<File[]> {
  const reader = directory.createReader();
  const files: File[] = [];
  for (;;) {
    const entries = await new Promise<FileSystemEntry[]>((resolve, reject) =>
      reader.readEntries(resolve, reject),
    );
    if (entries.length === 0) return files;
    const relevant = entries.filter(
      (entry): entry is FileSystemFileEntry => entry.isFile && relevantName(entry.name),
    );
    files.push(...(await Promise.all(relevant.map(resolveFile))));
  }
}

/**
 * Snapshot a browser drop for later selection. Call synchronously from the
 * event listener before awaiting other work, or the file list may expire.
 * @param data - Native drop payload.
 * @returns A selection snapshot with its original input mode.
 * @throws TransferError if multiple folders were dropped or directory access failed.
 * @example const { files, folder } = await droppedFiles(event.dataTransfer);
 */
export async function droppedFiles(data: DataTransfer): Promise<FileDrop> {
  try {
    const folders = directories(data);
    const folder = folders[0];
    if (!folder) return { files: Array.from(data.files), folder: false };
    if (folders.length > 1) throw new TransferError('folders');
    return { files: await listDirectory(folder), folder: true };
  } catch (cause) {
    if (cause instanceof TransferError) throw cause;
    throw new TransferError('read', cause);
  }
}

/**
 * Dispatch a local download from an attached anchor. Remove the temporary
 * element even if the browser blocks the synthetic click.
 * @param url - Local object URL for the exported inventory.
 * @param name - Canonical DOS filename or validated RttR copy name.
 * @returns Nothing. A click cannot tell us whether the user kept the file.
 * @throws A browser exception if the link cannot be created or clicked.
 */
function clickDownload(url: string, name: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
  }
}

/**
 * Request a local download of exactly the supplied byte range. The Blob
 * owns a copy, so subsequent edits cannot alter the requested file.
 * @param bytes - Verified bytes for a Gold inventory or a complete RttR save.
 * @param name - Selected download basename, with no directory components.
 * @returns Nothing. The browser can still cancel a dispatched download
 * without reporting an error. Ask the user to verify receipt separately.
 * @throws TransferError for invalid names or failed download setup.
 * @example download(bytes, 'TRANS900.DAT');
 */
export function download(bytes: Uint8Array, name: string): void {
  const canonical = canonicalName(name) ?? savName(name);
  if (!canonical) throw new TransferError('download');
  let url: string | undefined;
  try {
    const blob = new Blob([new Uint8Array(bytes)], { type: 'application/octet-stream' });
    url = URL.createObjectURL(blob);
    clickDownload(url, canonical);
    // Browsers can consume the URL after the click handler returns.
    setTimeout(URL.revokeObjectURL.bind(URL, url), releaseDelayMs);
  } catch (cause) {
    if (url !== undefined) URL.revokeObjectURL(url);
    throw new TransferError('download', cause);
  }
}
