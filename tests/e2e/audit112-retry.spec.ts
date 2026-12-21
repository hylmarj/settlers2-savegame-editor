import { expect, type Page } from '@playwright/test';
import { editedSave } from './support/inputFiles';
import { it } from './support/scenarios';

it.use({ localFile: true });

/**
 * Make one local Blob URL allocation fail, then restore the native method.
 * This simulates a synchronous dispatch failure. It does not approximate a
 * user cancelling the browser's Save As dialog after the link was clicked.
 *
 * @param page - The page that already dispatched and verified its first file.
 * @returns A promise resolved after the one-shot failure is armed.
 */
async function failNextDownload(page: Page): Promise<void> {
  await page.evaluate(() => {
    const original = URL.createObjectURL;
    URL.createObjectURL = () => {
      URL.createObjectURL = original;
      throw new Error('Simulated Blob URL allocation failure');
    };
  });
}

for (const [locale, message] of [
  ['en', 'The browser could not download the file. Try again.'],
  ['cs', 'Prohlížeči se nepodařilo soubor stáhnout. Zkus to znovu.'],
] as const) {
  it(`shows only the failure of a repeated download in ${locale} and keeps the original receipt`, async ({
    page,
    loaded,
  }) => {
    const expected = editedSave([0, 'boards', 500]);
    const failure = loaded.control('export-error');
    await loaded.control(`lang-${locale}`).click();
    await loaded.enter('boards', 500);
    await loaded.download(expected);

    await failNextDownload(page);
    await loaded.control('save').click();
    await expect(failure).toHaveText(message);
    // A previous receipt still protects this revision, but it must not read
    // as a success message for the attempt that just failed.
    await expect(loaded.control('confirmed')).toHaveCount(0);
    await expect(loaded.control('confirm-saved')).toHaveCount(0);
    await loaded.verifyCopy(expected, 'TRANS900.DAT');
    await expect(failure).toHaveCount(0);
    await expect(loaded.control('confirmed')).toBeVisible();

    await loaded.enter('boards', 501);
    await expect(loaded.control('confirmed')).toHaveCount(0);
    await expect(loaded.control('save')).toBeEnabled();
  });
}
