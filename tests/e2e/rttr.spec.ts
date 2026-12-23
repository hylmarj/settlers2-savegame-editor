import { expect } from '@playwright/test';
import { rttrFixture } from '../fixtures/rttr';
import { rttr } from '../../src/i18n/rttr';
import { upload } from './support/inputFiles';
import { expectOptionsToFit, expectPageToFit } from './support/layout';
import { it } from './support/scenarios';

it.describe('Offline Return to the Roots files', () => {
  it.use({ localFile: true });
  for (const version of [9, 14, 15] as const) {
    it(`edits v${version} through the same map and preserves the original SAV layout @smoke`, async ({
      editor,
    }) => {
      const name = 'Îles.SAV';
      const fixture = rttrFixture({ version, packed: version === 15 });
      await editor.load(name, fixture.bytes);
      await expect(editor.control('edition')).toHaveText('Return to the Roots');
      await expect(editor.control('player').locator('option')).toHaveText([
        'Player 1 · Kai',
        'Player 2 · Ada',
      ]);
      await expect(editor.control('building').locator('option')).toHaveCount(5);
      await expect(editor.quantity('wine')).toHaveCount(version === 9 ? 0 : 1);
      await editor.selectMarker(3);
      await editor.enter('boards', 1);
      await expect(editor.quantity('boards')).toHaveAttribute('aria-invalid', 'true');
      await editor.enter('boards', 120);
      await editor.enter('builders', 42);
      await editor.language('fr');
      await expect(editor.quantity('builders')).toHaveAccessibleName(rttr.fr.builders);
      await expect(editor.quantity('boards')).toHaveValue('120');
      await editor.control('player').selectOption('1');
      await editor.enter('generals', 7);
      await editor.expectScope(3, 2, 2);
      const { locations, raw, totals, goods } = fixture;
      const changed = Buffer.from(raw);
      for (const [id, owner, row, amount, free, delta] of [
        [3, 0, 23, 120, 118, 100],
        [3, 0, goods + 19, 42, 42, 42],
        [6, 1, goods + 25, 7, 7, 7],
      ] as const) {
        const start = locations[id]! + row * 9;
        changed.writeUInt32BE(amount, start);
        changed.writeUInt32BE(free, start + 4);
        changed.writeUInt32BE(200 + delta, totals[owner]! + row * 4);
      }
      const output = await editor.download(fixture.encode(changed), 'Îles-edited.sav');
      await editor.load('copy.sav', output);
      await editor.selectMarker(3);
      await expect(editor.quantity('builders')).toHaveValue('42');
      await expect(editor.quantity('boards')).toHaveValue('120');
      await editor.load();
      await expect(editor.control('edition')).toHaveText('Gold Edition');
      await expect(editor.quantity('builders')).toHaveCount(0);
      await expect(editor.page.locator('a[href="#workers"]')).toHaveCount(0);
      await expect(editor.quantity('boards')).toHaveValue('22');
    });
  }
});

it('reaches civilian workers on a narrow screen and translates both previews', async ({
  editor,
}) => {
  await editor.page.setViewportSize({ width: 320, height: 760 });
  await editor.load('Island.sav', rttrFixture({ wine: false, leather: false }).bytes);
  await editor.language('fr');
  await expectOptionsToFit(editor.page, 'building');
  const shortcut = editor.page.getByRole('link', { name: 'Métiers civils', exact: true });
  await expect(shortcut).toHaveAttribute('href', '#workers');
  await shortcut.click();
  await expect(editor.page.locator('#workers h2')).toBeInViewport({ ratio: 1 });
  await expectPageToFit(editor.page);
  await editor.planBatch('workers', 'set', 12);
  await expect(editor.control('bulk-preview')).toContainText('métiers');
  await editor.language('cs');
  await expect(editor.control('bulk-preview')).toContainText(
    'U každé z 26 profesí nastavíš počet na 12.',
  );
  await editor.control('operation').selectOption('add');
  await expect(editor.control('bulk-preview')).toContainText(
    'U každé z 26 profesí zvýšíš počet o 12. Celkem přibude 312.',
  );
  await expect(editor.quantity('ham')).toHaveAccessibleName('Maso');
  await expect(editor.quantity('pigs')).toHaveAccessibleName('Vepř');
  await editor.enter('boards', 1);
  await expect(editor.page.locator('#hint-boards')).toContainText('Zadej celé číslo od 2 do');
  await editor.enter('boards', 2);
  await expect(editor.quantity('boards')).not.toHaveAttribute('aria-invalid', 'true');
});

it('offers mixed drops, filters disabled add-ons and undoes civilian batches', async ({
  editor,
}) => {
  await editor.drop(
    upload('TRANS900.DAT'),
    upload('Map.sav', rttrFixture({ wine: false, leather: false }).bytes),
  );
  await expect(editor.control('slot-TRANS900.DAT')).toBeVisible();
  await editor.control('slot-Map.sav').click();
  await editor.expectDocument('Map.sav');
  await expect(editor.quantity('grapes')).toHaveCount(0);
  await editor.batch('workers', 'set', 12);
  await expect(editor.quantity('scouts')).toHaveValue('12');
  await expect(editor.quantity('privates')).toHaveValue('10');
  await editor.control('undo').click();
  await expect(editor.quantity('scouts')).toHaveValue('0');
});
it('refuses a future snapshot without retaining the previous warehouse', async ({ loaded }) => {
  const { bytes } = rttrFixture({ mutate: (raw) => raw.writeUInt32BE(16, 4) });
  await loaded.control('file').setInputFiles(upload('Future.sav', bytes));
  await expect(loaded.control('error')).toBeVisible();
  await expect(loaded.control('editor')).toHaveCount(0);
});
