/** @jest-environment jsdom */
import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/preact';
import { TransferError } from '../../../src/files/TransferError';
import { cs } from '../../../src/i18n/cs';
import { en } from '../../../src/i18n/en';
import { canLeave, choose, click, control, downloadCopy, enter, openFixture } from './fixture';

it.each([
  { language: 'en', labels: en },
  { language: 'cs', labels: cs },
] as const)(
  'reports only the latest download failure in $language without losing an earlier receipt',
  async ({ language, labels }) => {
    const { download } = await openFixture();
    choose('language', language);
    enter('boards', 500);
    downloadCopy();
    click('confirm-saved');
    expect(control('confirmed').textContent).toContain(labels.saved);

    // Repeating the same download should not revoke the previous receipt.
    download.mockImplementationOnce(() => {
      throw new TransferError('download');
    });
    downloadCopy();
    expect(control('export-error').textContent).toContain(labels.errors.download);
    expect(screen.queryByTestId('confirmed')).toBeNull();
    expect(screen.queryByTestId('confirm-saved')).toBeNull();
    expect(canLeave()).toBe(true);

    downloadCopy();
    expect(download).toHaveBeenCalledTimes(3);
    expect(screen.queryByTestId('export-error')).toBeNull();
    expect(control('confirmed').textContent).toContain(labels.saved);

    // New contents must still need a separate confirmation.
    enter('boards', 501);
    expect(screen.queryByTestId('confirmed')).toBeNull();
    expect(canLeave()).toBe(false);
    click('undo');
    expect(control('confirmed').textContent).toContain(labels.saved);
    expect(canLeave()).toBe(true);
  },
);
