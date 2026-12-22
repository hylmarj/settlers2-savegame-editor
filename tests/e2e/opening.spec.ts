import { expect } from '@playwright/test';
import { en } from '../../src/i18n/en';
import { cs } from '../../src/i18n/cs';
import { it } from './support/scenarios';
import {
  collidingCopies,
  conflictingOwnership,
  editedSave,
  saveDirectory,
  upload,
} from './support/inputFiles';

it.describe('Save selection', () => {
  it('recognizes two players and skips a deleted inventory record @smoke', async ({ loaded }) => {
    await expect(loaded.control('filename')).toContainText('TRANS900.DAT');
    await expect(loaded.control('player').locator('option')).toHaveCount(2);
    await expect(loaded.control('building').locator('option')).toHaveCount(3);
    await expect(loaded.control('row-2')).toHaveCount(0);
    await expect(loaded.control('marker-2')).toHaveCount(0);
    await expect(loaded.control('row-5')).toContainText('Harbor');
    await expect(loaded.quantity('boards')).toHaveValue('22');
    await expect(loaded.control('save')).toBeDisabled();
  });

  it('uses the selected slot in a SAVE directory containing companion files', async ({
    editor,
  }, info) => {
    await editor.openDirectory(await saveDirectory(info), 'TRANS900.DAT');
    await editor.selectSecondSlot();
  });

  it('withholds indistinguishable copies while keeping a distinct slot available', async ({
    editor,
  }, info) => {
    await editor.control('file').setInputFiles(await collidingCopies(info));
    const warning = editor.control('error');
    for (const [switchTo, catalog] of [
      [undefined, en],
      ['cs', cs],
      ['en', en],
    ] as const) {
      if (switchTo) await editor.control(`lang-${switchTo}`).click();
      await expect(warning).toContainText('TRANS900.DAT');
      await expect(warning).toContainText(catalog.ambiguousFiles);
      await expect(editor.control('slot-TRANS900.DAT')).toHaveCount(0);
      await expect(editor.control('slot-TRANS901.DAT')).toBeVisible();
    }
    await editor.control('slot-TRANS901.DAT').click();
    await expect(editor.quantity('boards')).toHaveValue('321');
    await expect(warning).toBeHidden();
  });

  it('skips an unverified headquarters and preserves it when editing a verified harbor', async ({
    editor,
  }) => {
    const chooser = await editor.choose('Open save');
    await chooser.setFiles(upload('TRANS901.DAT', conflictingOwnership()));
    await expect(editor.control('editor')).toBeVisible();
    await expect(editor.control('row-1')).toHaveCount(0);
    await expect(editor.control('marker-1')).toHaveCount(0);
    await editor.selectMarker(5);
    await expect(editor.control('player')).toHaveValue('1');
    await editor.enter('generals', 1234);
    await editor.download(conflictingOwnership(editedSave([5, 'generals', 1234])), 'TRANS901.DAT');
  });

  it('lets the user choose a dropped save regardless of input order', async ({ editor }) => {
    await editor.drop('TRANS901.DAT', 'MAILS900.DAT', 'TRANS900.DAT');
    await expect(editor.control('slot-TRANS901.DAT')).toBeVisible();
    await editor.control('slot-TRANS900.DAT').click();
    await expect(editor.control('filename')).toContainText('TRANS900.DAT');
    await expect(editor.quantity('privates')).toHaveValue('22');
  });

  for (const name of ['MAILS900.DAT', 'DESKT900.DAT', 'MAILS900(1).DAT']) {
    it(`explains which save to use after selecting ${name} and clears stale stock`, async ({
      loaded,
    }) => {
      await loaded.control('file').setInputFiles(upload(name, new Uint8Array(16)));
      await expect(loaded.control('error')).toContainText('TRANS900.DAT');
      await expect(loaded.control('editor')).toBeHidden();
      await loaded.load('TRANS901.DAT');
      await expect(loaded.control('error')).toBeHidden();
      await expect(loaded.control('filename')).toContainText('TRANS901.DAT');
    });
  }

  for (const size of [0, 16, 20000]) {
    it(`rejects invalid data named TRANS900.DAT (${size} bytes)`, async ({ editor }) => {
      await editor.control('file').setInputFiles(upload('TRANS900.DAT', new Uint8Array(size)));
      await expect(editor.control('error')).toBeVisible();
      await expect(editor.control('editor')).toBeHidden();
      await expect(editor.control('save')).toBeHidden();
    });
  }

  for (const action of ['closing', 'replacing'] as const) {
    it(`requires consent before ${action} a modified slot and clears discarded edits`, async ({
      loaded,
    }) => {
      const request =
        action === 'closing'
          ? () => loaded.control('exit').click()
          : () => loaded.control('file').setInputFiles(upload('TRANS901.DAT'));
      await loaded.enter('boards', 501);
      expect(await loaded.answerDiscard(request, 'dismiss')).toBe(en.discard);
      await expect(loaded.control('filename')).toContainText('TRANS900.DAT');
      await expect(loaded.quantity('boards')).toHaveValue('501');

      await loaded.control('lang-cs').click();
      expect(await loaded.answerDiscard(request, 'accept')).toBe(cs.discard);
      if (action === 'closing') {
        await expect(loaded.control('editor')).toBeHidden();
        await expect(loaded.control('demo')).toBeVisible();
        await loaded.load('TRANS901.DAT');
      }
      await expect(loaded.control('filename')).toContainText('TRANS901.DAT');
      await expect(loaded.quantity('boards')).toHaveValue('22');
      await expect(loaded.control('undo')).toBeDisabled();
    });
  }

  it('closes the latest exported revision without asking to discard it', async ({ loaded }) => {
    await loaded.enter('generals', 17);
    await loaded.download(editedSave([0, 'generals', 17]));
    await loaded.control('exit').click();
    await expect(loaded.control('editor')).toBeHidden();
    await expect(loaded.control('demo')).toBeVisible();
  });

  it('keeps the built-in example separate from real exports', async ({ editor }) => {
    await editor.control('demo').click();
    await editor.enter('generals', 555);
    await expect(editor.control('save')).toBeDisabled();
    await editor.load();
    await expect(editor.quantity('generals')).toHaveValue('0');
    await expect(editor.control('undo')).toBeDisabled();
  });
});
