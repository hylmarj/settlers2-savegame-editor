import { expect } from '@jest/globals';
import { SaveError } from '../../../src/core/SaveError';
import type { SaveErrorCode } from '../../../src/core/SaveErrorCode';
import { createSave, fixtureLayout } from '../../fixtures/createSave';

/**
 * Alter selected little-endian fields in a fresh synthetic save. The default
 * width is one word so callers must opt in to byte or double-word mutations.
 * @param fields - Absolute offset, value and optional width for each patch.
 * @returns A new fixture with only the requested fields altered.
 * @example const invalidSignature = altered([0,0]);
 */
export function altered(
  ...fields: readonly (readonly [number, number, (1 | 2 | 4)?])[]
): Uint8Array {
  const data = createSave();
  const view = new DataView(data.buffer);
  for (const [offset, value, width = 2] of fields) {
    switch (width) {
      case 1:
        view.setUint8(offset, value);
        break;
      case 2:
        view.setUint16(offset, value, true);
        break;
      case 4:
        view.setUint32(offset, value, true);
        break;
    }
  }
  return data;
}

/**
 * Assert that a public operation failed with its expected domain code. A raw
 * DataView exception or a generic failure is always a regression.
 * @param run - Synchronous operation which must reject its input.
 * @param code - Expected locale-independent reason.
 * @returns Nothing. Fails the test if no exception is thrown.
 * @throws Error if the operation succeeds or reports the wrong failure.
 */
export function expectSaveError(run: () => unknown, code: SaveErrorCode): void {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(SaveError);
    expect(error).toMatchObject({ name: 'SaveError', code });
    return;
  }
  throw new Error('Expected SaveError with code ' + code);
}

/**
 * Calculate an independent absolute address in the fixture.
 * @param id - Synthetic inventory slot index.
 * @param displacement - Byte offset within the record.
 * @returns Absolute byte address without consulting the production layout.
 */
export function slot(id: number, displacement = 0): number {
  return fixtureLayout.inventories + 141 * id + displacement;
}

/**
 * Compare binary content without Jest materializing a diff of the whole save.
 * @param actual - Exported file with arbitrary byte offset.
 * @param expected - Independently patched expected file.
 * @returns Nothing if byte lengths and all content match.
 */
export function expectBytes(actual: Uint8Array, expected: Uint8Array): void {
  expect(Buffer.compare(actual, expected)).toBe(0);
}
