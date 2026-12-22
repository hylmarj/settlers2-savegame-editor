import { mkdir, utimes, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { TestInfo } from '@playwright/test';
import { createSave, fixtureLayout } from '../../fixtures/createSave';
import { inventoryContract } from '../../fixtures/inventoryContract';
import type { ItemId } from '../../../src/model/ItemId';

/**
 * Create a browser upload payload in memory. An omitted byte array is a fresh
 * synthetic save, never a user's file or a copy of the bundled example.
 *
 * @param name - Filename as supplied by the operating system.
 * @param data - Override the fixture for negative or reimport tests.
 * @returns A file ready for Playwright's setInputFiles.
 * @example await input.setInputFiles(upload('TRANS900(1).DAT'));
 */
export function upload(name: string, data: Uint8Array = createSave()) {
  return { name, mimeType: 'application/octet-stream', buffer: Buffer.from(data) };
}

/**
 * Create a disposable directory for webkitdirectory selection. Different board
 * counts make a stale selection observable without relying on filename text.
 *
 * @param info - Test-scoped output directory, unique per worker and retry.
 * @returns Absolute path of the synthetic SAVE directory.
 */
export async function saveDirectory(info: TestInfo): Promise<string> {
  const directory = info.outputPath('SAVE');
  const backup = join(directory, 'backup');
  await mkdir(backup, { recursive: true });
  await writeFile(join(backup, 'TRANS902.DAT'), createSave());
  const files = [
    upload('TRANS900.DAT'),
    upload('TRANS901.DAT', editedSave([0, 'boards', 321])),
    upload('MAILS900.DAT', new Uint8Array(16)),
  ];
  await Promise.all(files.map((file) => writeFile(join(directory, file.name), file.buffer)));
  return directory;
}

/**
 * Write two different positions with matching names, sizes and timestamps.
 * A third, distinguishable file checks that the chooser still offers safe slots.
 * @param info - Test-scoped output directory for the three source folders.
 * @returns Absolute paths for one multi-file selection.
 */
export async function collidingCopies(info: TestInfo): Promise<string[]> {
  const modified = new Date('2020-05-01T10:00:00Z');
  const files = [
    upload('TRANS900.DAT'),
    upload('TRANS900.DAT', editedSave([0, 'boards', 700])),
    upload('TRANS901.DAT', editedSave([0, 'boards', 321])),
  ];
  return Promise.all(
    files.map(async (file, index) => {
      const folder = info.outputPath('copy-' + index);
      await mkdir(folder, { recursive: true });
      const path = join(folder, file.name);
      await writeFile(path, file.buffer);
      await utimes(path, modified, modified);
      return path;
    }),
  );
}

/** Deliberately independent of the application codec to detect a shared indexing defect. */
const offsets = new Map(inventoryContract.map(([key, offset]) => [key, offset]));

/**
 * Build a byte-exact download oracle using the file format's fixed record size.
 * The reference includes untouched workers, free records and unrelated metadata.
 *
 * @param edits - Tuples of storage record, inventory key and required final value.
 * @returns Expected byte sequence for a full exported save.
 * @throws RangeError if a new item has no independently reviewed byte position.
 * @example const bytes = editedSave([1, 'generals', 555], [3, 'boards', 1200]);
 */
export function editedSave(...edits: readonly [id: number, item: ItemId, value: number][]): Buffer {
  const expected = Buffer.from(createSave());
  for (const [id, item, value] of edits) {
    const offset = offsets.get(item);
    if (offset === undefined) throw new RangeError('Missing test offset for ' + item);
    expected.writeUInt16LE(value, fixtureLayout.inventories + id * 141 + offset);
  }
  return expected;
}

/**
 * Declare fewer used building records while preserving all five live references.
 * @param used - Replacement count in the 34-byte structure table header.
 * @returns A fresh copy whose only mutation is the little-endian used count.
 */
export function inconsistentBuildingCount(used: number): Buffer {
  const bytes = Buffer.from(createSave());
  bytes.writeUInt32LE(used, fixtureLayout.structures - 34 + 16);
  return bytes;
}

/**
 * Move the second flag to the occupied entrance at (32, 26). Both affected
 * buildings must be excluded, including the one encountered first.
 * @param data - Valid synthetic source or an expected post-edit copy.
 * @returns A copy with ambiguous entrances for inventories 1 and 3.
 */
export function overlappingEntrances(data: Uint8Array = createSave()): Buffer {
  const bytes = Buffer.from(data);
  // Skip the file header, one active flag and the next flag's four-byte prefix.
  bytes.writeUInt16LE(32, 18 + 38 + 4);
  return bytes;
}

/**
 * Change the enemy headquarters owner without changing its entrance flag.
 * The harbor remains linked to player 2. This catches accidental coupling
 * between a player's existence and the presence of their headquarters.
 *
 * @param data - Valid synthetic source or an expected post-edit copy.
 * @returns A patched copy whose headquarters must be skipped on import.
 */
export function conflictingOwnership(data: Uint8Array = createSave()): Buffer {
  const result = Buffer.from(data);
  const secondBuilding = fixtureLayout.structures + 28;
  result.writeUInt8(0, secondBuilding + 3);
  return result;
}
