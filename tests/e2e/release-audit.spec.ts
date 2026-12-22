import { expect } from '@playwright/test';
import { en } from '../../src/i18n/en';
import { it } from './support/scenarios';
import type { EditorPage } from './support/EditorPage';
import {
  editedSave,
  inconsistentBuildingCount,
  overlappingEntrances,
  upload,
} from './support/inputFiles';

it.use({ localFile: true });

it.describe('Native editing history', () => {
  it('drops native history when a new save reuses the same building and value', async ({
    loaded,
  }) => {
    await loaded.typeQuantity('logs', 64);
    await loaded.answerDiscard(
      () =>
        loaded.control('file').setInputFiles(upload('TRANS901.DAT', editedSave([0, 'logs', 64]))),
      'accept',
    );
    await expect(loaded.control('filename')).toHaveText('TRANS901.DAT');
    const field = loaded.quantity('logs');
    await field.click();
    await field.press('ControlOrMeta+z');
    await expect(field).toHaveValue('64');
    await loaded.expectScope(0, 0, 0);
    await expect(loaded.control('undo')).toBeDisabled();
    await expect(loaded.control('save')).toBeDisabled();
  });

  // A matching destination value is essential. The browser may preserve its
  // undo stack when a renderer reuses an input without assigning a new value.
  for (const [route, item, original, typed, destination] of [
    ['selector', 'logs', 12, 4, 4],
    ['selector', 'logs', 12, 88, 4],
    ['directory', 'logs', 47, 64, 64],
    ['map', 'boards', 22, 17, 17],
    ['player', 'generals', 0, 2, 2],
  ] as const) {
    it(`isolates Undo and Redo after typing ${typed} ${item} and switching via the ${route}`, async ({
      editor,
    }) => {
      const id = route === 'player' ? 1 : 3;
      await editor.load('TRANS900.DAT', editedSave([0, item, original], [id, item, destination]));
      const field = editor.quantity(item);
      await expect(field).toHaveValue(String(original));
      await editor.typeQuantity(item, typed);
      switch (route) {
        case 'selector':
          await editor.control('building').selectOption(String(id));
          break;
        case 'directory':
          await editor.control('row-3').click();
          break;
        case 'map':
          await editor.selectMarker(id);
          break;
        case 'player':
          await editor.control('player').selectOption('1');
          break;
      }
      await expect(editor.control('building')).toHaveValue(String(id));
      await expect(field).toHaveValue(String(destination));
      await field.click();
      for (const shortcut of ['ControlOrMeta+z', 'ControlOrMeta+y', 'ControlOrMeta+Shift+z']) {
        await field.press(shortcut);
        await expect(field).toHaveValue(String(destination));
        await editor.expectScope(1, 1, 1);
      }
      await expect(editor.control('changes')).not.toContainText(
        id === 1 ? 'Player 2' : 'Warehouse 1',
      );
      await editor.download(editedSave([0, item, typed], [id, item, destination]));
    });
  }
});

/**
 * Decline both ways to lose a draft. Checking the slot and the edited quantity
 * catches a replacement that happened despite showing a confirmation dialog.
 * @param editor - Editor containing a dirty copy of TRANS900.DAT.
 * @param boards - Expected headquarters stock after each dismissal.
 * @returns A promise resolved once both prompts have left the draft intact.
 */
async function expectDraftProtected(editor: EditorPage, boards: number): Promise<void> {
  const leave = [
    () => editor.control('exit').click(),
    () => editor.control('file').setInputFiles(upload('TRANS901.DAT')),
  ];
  for (const action of leave) {
    expect(await editor.answerDiscard(action, 'dismiss')).toBe(en.discard);
    await expect(editor.control('filename')).toHaveText('TRANS900.DAT');
    await expect(editor.quantity('boards')).toHaveValue(String(boards));
  }
}

/**
 * Verify the pending state independently of the browser download result.
 * @param editor - Editor that dispatched the prepared copy.
 * @returns A promise resolved after the controls and both exit paths are checked.
 */
async function expectPendingCopy(editor: EditorPage): Promise<void> {
  await expect(editor.control('prepared')).toBeVisible();
  await expect(editor.control('confirm-saved')).toBeVisible();
  await expect(editor.control('confirmed')).toBeHidden();
  await expectDraftProtected(editor, 513);
}

it.describe('Download protection', () => {
  it.describe('Browser policy', () => {
    it.use({ acceptDownloads: false });

    it('protects edits after the browser refuses the download', async ({ loaded }) => {
      await loaded.enter('boards', 513);
      const download = await loaded.requestDownload();
      expect(await download.failure()).toBeTruthy();
      await expectPendingCopy(loaded);
    });
  });

  it('protects edits after a cancelled link and permits a verified retry', async ({ loaded }) => {
    await loaded.enter('boards', 513);
    await loaded.control('agree').check();
    // Cancel one actual activation. Keep the retry on the unmodified browser path.
    const cancellation = await loaded.page.evaluateHandle(() => {
      const state = { name: '' };
      const controller = new AbortController();
      document.addEventListener(
        'click',
        (event) => {
          if (event.target instanceof HTMLAnchorElement && event.target.download) {
            event.preventDefault();
            if (event.defaultPrevented) state.name = event.target.download;
            controller.abort();
          }
        },
        { capture: true, signal: controller.signal },
      );
      return state;
    });
    await loaded.control('save').click();
    expect(await cancellation.evaluate((state) => state.name)).toBe('TRANS900.DAT');
    await cancellation.dispose();
    await expectPendingCopy(loaded);
    await loaded.download(editedSave([0, 'boards', 513]));
  });

  it('protects even a completed download until receipt is confirmed for that exact revision', async ({
    loaded,
  }) => {
    await loaded.enter('boards', 513);
    await expect(loaded.control('confirm-saved')).toBeHidden();
    await loaded.verifyCopy(editedSave([0, 'boards', 513]));
    await expectPendingCopy(loaded);
    await loaded.confirmCopy();
    await loaded.enter('boards', 514);
    await expect(loaded.control('confirmed')).toBeHidden();
    await expect(loaded.control('confirm-saved')).toBeHidden();
    await expectDraftProtected(loaded, 514);
    await loaded.download(editedSave([0, 'boards', 514]));
    await loaded.load('TRANS901.DAT');
    await expect(loaded.quantity('boards')).toHaveValue('22');
    await expect(loaded.control('confirmed')).toBeHidden();
  });

  it('withdraws an unconfirmed copy when the draft changes again', async ({ loaded }) => {
    await loaded.enter('boards', 513);
    await loaded.verifyCopy(editedSave([0, 'boards', 513]));
    await loaded.enter('boards', 520);
    await expect(loaded.control('prepared')).toBeHidden();
    await expect(loaded.control('confirm-saved')).toBeHidden();
    await expectDraftProtected(loaded, 520);
  });
});

it.describe('Damaged save data', () => {
  for (const count of [0, 4]) {
    it(`rejects five live buildings when the header declares only ${count}`, async ({ loaded }) => {
      await loaded
        .control('file')
        .setInputFiles(upload('TRANS901.DAT', inconsistentBuildingCount(count)));
      await expect(loaded.control('error')).toBeVisible();
      await expect(loaded.control('editor')).toBeHidden();
      await expect(loaded.control('save')).toBeHidden();
    });
  }

  it('excludes both buildings at a shared entrance while preserving their bytes', async ({
    editor,
  }) => {
    await editor.load('TRANS900.DAT', overlappingEntrances());
    for (const id of [1, 3]) {
      await expect(editor.control(`row-${id}`)).toHaveCount(0);
      await expect(editor.control(`marker-${id}`)).toHaveCount(0);
    }
    for (const id of [0, 4, 5]) await expect(editor.control(`row-${id}`)).toBeVisible();
    await editor.selectMarker(5);
    await editor.enter('generals', 42);
    await editor.download(overlappingEntrances(editedSave([5, 'generals', 42])));
  });
});
