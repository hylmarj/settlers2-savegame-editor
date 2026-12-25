import { expect } from '@playwright/test';
import { dictionaries } from '../../src/i18n/locale';
import { it } from './support/scenarios';
import { editedSave, upload } from './support/inputFiles';

it.use({ localFile: true });

it.describe('Downloaded HTML', () => {
  it('decodes the inventory artwork without external files', async ({ loaded }) => {
    const images = loaded.control('editor').locator('img');
    await expect.poll(() => images.count()).toBeGreaterThanOrEqual(61);
    await images.evaluateAll((nodes) =>
      Promise.all(
        nodes.map((node) => {
          if (!(node instanceof HTMLImageElement)) throw new Error('Expected an inventory image');
          return node.decode();
        }),
      ),
    );
  });

  it('edits Gold workers and pack donkeys across three storage types offline', async ({
    loaded,
  }) => {
    await loaded.page.setViewportSize({ width: 320, height: 760 });
    const shortcut = loaded.page.locator('a[href="#workers"]');
    await expect(shortcut).toHaveAccessibleName('Civilian workers');
    await shortcut.click();
    await expect(loaded.page.locator('#workers h2')).toBeInViewport({ ratio: 1 });
    await expect(loaded.page.locator('#workers input')).toHaveCount(25);
    await expect(loaded.quantity('builders')).toHaveValue('4');
    await loaded.enter('helpers', 101);
    await loaded.selectMarker(3);
    await loaded.batch('workers', 'set', 513);
    await loaded.expectScope(26, 2, 1);
    await expect(loaded.quantity('packDonkeys')).toHaveValue('513');
    await expect(loaded.quantity('generals')).toHaveValue('1');
    await loaded.control('undo').click();
    await loaded.expectScope(1, 1, 1);
    await expect(loaded.quantity('packDonkeys')).toHaveValue('0');
    await loaded.enter('scouts', 17);
    await loaded.enter('shipwrights', 23);
    await loaded.selectMarker(5);
    await loaded.enter('packDonkeys', 257);
    await loaded.expectScope(4, 3, 2);
    const copy = await loaded.download(
      editedSave(
        [0, 'helpers', 101],
        [3, 'scouts', 17],
        [3, 'shipwrights', 23],
        [5, 'packDonkeys', 257],
      ),
    );
    await loaded.load('TRANS901.DAT', copy);
    await expect(loaded.quantity('helpers')).toHaveValue('101');
    await loaded.selectMarker(3);
    await expect(loaded.quantity('scouts')).toHaveValue('17');
    await expect(loaded.quantity('shipwrights')).toHaveValue('23');
    await loaded.selectMarker(5);
    await expect(loaded.quantity('packDonkeys')).toHaveValue('257');
  });

  for (const [from, to] of [
    ['ru', 'uk'],
    ['uk', 'ru'],
    ['de', 'pl'],
    ['pl', 'es'],
    ['es', 'de'],
    ['fr', 'cs'],
  ] as const) {
    it(`preserves two inventories and the receipt when switching from ${from} to ${to} offline`, async ({
      loaded,
    }) => {
      const first = dictionaries[from];
      const second = dictionaries[to];
      await loaded.language(from);
      await loaded.selectMarker(3);
      await loaded.enter('boards', 1234);
      await loaded.selectMarker(5);
      await loaded.enter('generals', 10000);
      await expect(loaded.control('invalid')).toContainText(first.invalid);
      await loaded.language(to);
      await expect(loaded.control('invalid')).toContainText(second.invalid);
      await expect(loaded.control('player')).toHaveValue('1');
      await expect(loaded.control('building')).toHaveValue('5');
      await expect(loaded.quantity('generals')).toHaveValue('10000');
      await expect(loaded.control('save')).toBeDisabled();
      await loaded.control('undo').click();
      await expect(loaded.quantity('generals')).toHaveValue('4');
      await loaded.enter('generals', 17);
      await loaded.expectScope(2, 2, 2);
      await expect(loaded.control('opponent')).toContainText(second.opposing);
      await loaded.verifyCopy(editedSave([3, 'boards', 1234], [5, 'generals', 17]));
      await expect(loaded.control('prepared')).toHaveText(second.prepared);
      await loaded.language(from);
      await expect(loaded.control('confirm-saved')).toHaveAccessibleName(first.confirmSaved);
      await loaded.confirmCopy();
      await expect(loaded.control('confirmed')).toHaveText(first.saved);
    });
  }

  for (const name of ['S900', 'TRANS900(1).DAT', 'trans900.dat']) {
    it(`opens ${name} locally and downloads a canonical DOS filename offline @smoke`, async ({
      editor,
    }) => {
      await editor.load(name);
      await editor.language('cs');
      await expect(editor.control('filename')).toHaveText(name);
      await expect(editor.control('export-name')).toContainText('TRANS900.DAT');
      await expect(editor.quantity('boards')).toHaveAccessibleName('Prkna');
      await editor.enter('generals', 9999);
      await editor.download(editedSave([0, 'generals', 9999]));
    });
  }

  it('distinguishes a selected duplicate from its DOS target and counts every affected player', async ({
    editor,
  }) => {
    const source = 'TRANS901(1).DAT';
    const target = 'TRANS901.DAT';
    await editor
      .control('file')
      .setInputFiles([upload(target), upload(source, editedSave([0, 'boards', 700]))]);
    await editor.control(`slot-${source}`).click();
    await expect(editor.control('filename')).toHaveText(source);
    await expect(editor.quantity('boards')).toHaveValue('700');
    await editor.control('agree').check();
    await editor.enter('logs', 84);
    await editor.enter('generals', 14);
    await editor.expectScope(2, 1, 1);
    await editor.selectMarker(3);
    await editor.enter('stones', 520);
    await editor.expectScope(3, 2, 1);
    await editor.selectMarker(5);
    await editor.enter('privates', 90);
    await editor.expectScope(4, 3, 2);
    await expect(editor.control('opponent')).toBeVisible();
    await expect(editor.control('save')).toBeEnabled();

    await editor.language('cs');
    await editor.expectScope(4, 3, 2);
    await expect(editor.control('filename')).toHaveText(source);
    for (const label of ['Hráč 1', 'Velitelství', 'Sklad 1', 'Hráč 2', 'Přístav 1']) {
      await expect(editor.control('changes')).toContainText(label);
    }
    const expected = editedSave(
      [0, 'boards', 700],
      [0, 'logs', 84],
      [0, 'generals', 14],
      [3, 'stones', 520],
      [5, 'privates', 90],
    );
    await editor.download(expected, target);
  });
});
