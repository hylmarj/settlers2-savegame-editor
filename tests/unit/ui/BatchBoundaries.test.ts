/** @jest-environment jsdom */
import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/preact';
import { altered, expectBytes, slot } from '../core/saveAssertions';
import { batch, click, control, downloadCopy, openFixture } from './fixture';

/**
 * Pin each category to its reviewed DOS 1.51 word positions. Read neither
 * the membership table shared by the form and the stock panels nor the
 * production offset map. Compare the entire export so that a missing item
 * or a change to any other building fails the same test.
 */
it.each([
  { group: 'all', offsets: Array.from({ length: 31 }, (_, word) => word * 2) },
  { group: 'building', offsets: [0, 2, 4] },
  { group: 'food', offsets: [6, 8, 10, 12, 14, 16, 18, 20] },
  { group: 'mining', offsets: [22, 24, 26, 28, 30] },
  { group: 'tools', offsets: [32, 34, 36, 38, 40, 42, 44, 46, 48, 50, 52, 54] },
  { group: 'equipment', offsets: [56, 58, 60] },
  {
    group: 'workers',
    offsets: [
      62, 64, 66, 68, 70, 72, 74, 76, 78, 80, 82, 84, 86, 88, 90, 92, 94, 96, 98, 100, 102, 104,
      116, 118, 120,
    ],
  },
  { group: 'army', offsets: [106, 108, 110, 112, 114] },
] as const)('writes only the $group words of the chosen warehouse', async ({ group, offsets }) => {
  const { download } = await openFixture();
  const warehouse = 3;
  // 0x0201 uses distinct nonzero bytes so a byte swap cannot pass unnoticed.
  const amount = 513;
  click(`row-${warehouse}`);
  batch(group, 'set', amount);
  downloadCopy();
  expect(download).toHaveBeenCalledTimes(1);
  const expected = altered(...offsets.map((offset) => [slot(warehouse, offset), amount] as const));
  expectBytes(download.mock.calls[0]![0], expected);
  expect(control('confirm-saved')).toBeDefined();

  // Undo must revert the whole category and invalidate its outstanding download.
  click('undo');
  expect(screen.queryByTestId('confirm-saved')).toBeNull();
  expect(control('undo')).toMatchObject({ disabled: true });
  expect(control('save')).toMatchObject({ disabled: true });
});
