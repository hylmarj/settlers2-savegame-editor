import { expect } from '@playwright/test';
import { en } from '../../../src/i18n/en';
import { cs } from '../../../src/i18n/cs';
import type { EditorPage } from './EditorPage';
import { selectDiskCopies, selectTimedCopies } from './inputFiles';
import { it } from './scenarios';

/**
 * Indistinguishable saves must stay hidden on both language changes. A
 * different slot must be readable, including the bytes specific to that slot.
 * @param editor - The editor immediately after selecting the three copies.
 * @returns A promise resolved once the safe slot has opened without a warning.
 */
async function expectAmbiguousCopies(editor: EditorPage): Promise<void> {
  const warning = editor.control('error');
  for (const [switchTo, catalog] of [
    [undefined, en],
    ['cs', cs],
    ['en', en],
  ] as const) {
    await it.step(
      switchTo ? 'Switch to ' + switchTo : 'Check initial English selection',
      async () => {
        if (switchTo) await editor.control(`lang-${switchTo}`).click();
        await expect(warning).toBeVisible();
        await expect(warning).toContainText('TRANS900.DAT');
        await expect(warning).toContainText(catalog.ambiguousFiles);
        await expect(editor.control('slot-TRANS900.DAT')).toHaveCount(0);
        await expect(editor.control('slot-TRANS901.DAT')).toBeVisible();
      },
    );
  }
  await editor.control('slot-TRANS901.DAT').click();
  await expect(editor.control('filename')).toHaveText('TRANS901.DAT');
  await expect(editor.quantity('boards')).toHaveValue('321');
  await expect(warning).toBeHidden();
}

/**
 * Register the same three independent checks in the normal suite and in
 * each WebKit round. Each test receives a new context and its own output path.
 * @returns Nothing. Playwright collects the cases under the calling suite.
 */
export function registerCopyScenarios(): void {
  it('withholds indistinguishable copies while keeping a distinct slot available', async ({
    editor,
  }, info) => {
    await selectDiskCopies(editor.control('file'), info);
    await expectAmbiguousCopies(editor);
  });

  it('withholds indistinguishable copies with different milliseconds in the same second', async ({
    editor,
  }) => {
    await selectTimedCopies(editor.control('file'), -750);
    await expectAmbiguousCopies(editor);
  });

  it('offers both copies when one millisecond separates two displayed seconds', async ({
    editor,
  }) => {
    await selectTimedCopies(editor.control('file'), 0);
    const copies = editor.control('slot-TRANS900.DAT');
    await expect(copies).toHaveCount(2);
    await expect(editor.control('error')).toHaveCount(0);
    await expect(editor.control('slot-TRANS901.DAT')).toBeVisible();
    await copies.nth(1).click();
    await expect(editor.control('filename')).toHaveText('TRANS900.DAT');
    await expect(editor.quantity('boards')).toHaveValue('700');
  });
}
