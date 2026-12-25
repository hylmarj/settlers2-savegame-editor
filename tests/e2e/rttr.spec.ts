import { expect } from '@playwright/test';
import { rttrFixture } from '../fixtures/rttr';
import { rttrVocabulary } from '../fixtures/rttrVocabulary';
import type { EditorPage } from './support/EditorPage';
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
      await expect(editor.quantity('builders')).toHaveAccessibleName(
        rttrVocabulary.builders.labels.fr,
      );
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
      await expect(editor.quantity('builders')).toHaveValue('4');
      await expect(editor.quantity('charcoalBurners')).toHaveCount(0);
      await expect(editor.page.locator('a[href="#workers"]')).toHaveCount(1);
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
  await expect(editor.control('bulk-preview')).toContainText('catégories');
  await editor.language('cs');
  await expect(editor.control('bulk-preview')).toContainText(
    'U každé z 26 skupin včetně přepravních oslů nastavíš počet na 12.',
  );
  await editor.control('operation').selectOption('add');
  await expect(editor.control('bulk-preview')).toContainText(
    'U každé z 26 skupin včetně přepravních oslů zvýšíš počet o 12. Celkem přibude 312.',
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

it.describe('RttR inventory review @patch201 @patch202', () => {
  // Use one plain snapshot for owner and reservation cases. The version
  // matrix above exercises compression, armor and the extra inventory rows.
  const plain = { packed: false, wine: false, leather: false } as const;
  it.setTimeout(60_000);

  it('warns about the computer in slot one and leaves the human in slot two unflagged', async ({
    editor,
  }) => {
    const { bytes } = rttrFixture({ ...plain, players: ['computer', 'human'] });
    await editor.language('cs');
    await editor.load('Reordered.sav', bytes);
    const player = editor.control('player');
    await expect(player).toHaveValue('1');
    await expect(player.locator('option:checked')).toHaveText('Hráč 2 · Ada');
    await expect(editor.control('building')).toHaveValue('6');
    await editor.enter('corporals', 7);
    await expect(editor.quantity('corporals')).toHaveAccessibleName('Desátníci');
    await expect(editor.control('changes')).toContainText('Desátníci');
    const warning = editor.control('opponent');
    await expect(warning).toHaveCount(0);
    await expect(editor.control('review-players')).toHaveCount(0);
    await editor.control('player').selectOption('0');
    await editor.enter('officers', 9);
    await expect(editor.quantity('officers')).toHaveAccessibleName('Plukovníci');
    await expect(editor.control('changes')).toContainText('Plukovníci');
    await expect(warning).toHaveText(
      'Kopie obsahuje změny u hráčů řízených počítačem (Hráč 1 · Kai).',
    );
    await editor.control('undo').click();
    await expect(warning).toHaveCount(0);
    await editor.expectScope(1, 1, 1);
  });

  it('keeps German rank names attached to their own quantities in the review', async ({
    editor,
  }) => {
    await editor.language('de');
    await editor.load('Ranks.sav', rttrFixture(plain).bytes);
    await expect(editor.quantity('privates')).toHaveAccessibleName('Schützen');
    await expect(editor.quantity('privates')).toHaveValue('10');
    await expect(editor.quantity('corporals')).toHaveAccessibleName('Gefreite');
    await editor.enter('corporals', 7);
    await expect(editor.control('changes')).toContainText('Gefreite');
    await expect(editor.quantity('privates')).toHaveValue('10');
    await editor.language('fr');
    await expect(editor.control('changes')).toContainText('Affranchis');
    await expect(editor.quantity('corporals')).toHaveValue('7');
  });

  it('lists one owner once for two buildings and keeps the original multiplayer order', async ({
    editor,
  }) => {
    await editor.load(
      'TwoStores.sav',
      rttrFixture({ ...plain, players: ['human', 'human'] }).bytes,
    );
    await expect(editor.control('building')).toHaveValue('1');
    await editor.enter('boards', 27);
    await editor.control('building').selectOption('3');
    await editor.enter('boards', 28);
    await expect(editor.control('review-players')).toHaveText(
      'Before saving, check which players are affected (Player 1 · Kai).',
    );
    await editor.expectScope(2, 2, 1);
    await editor.language('es');
    await expect(editor.control('row-3').getByAltText('Tablones')).toHaveCount(1);
    await expect(editor.control('changes')).toContainText('Tablones');
  });

  it('updates both player names after a language switch and undo on a narrow screen', async ({
    editor,
  }) => {
    await editor.page.setViewportSize({ width: 320, height: 760 });
    await editor.load('Shared.sav', rttrFixture({ ...plain, players: ['human', 'human'] }).bytes);
    await editor.enter('boards', 27);
    await editor.control('player').selectOption('1');
    await editor.enter('boards', 29);
    const reminder = editor.control('review-players');
    await expect(reminder).toHaveText(
      'Before saving, check which players are affected (Player 1 · Kai and Player 2 · Ada).',
    );
    await expect(editor.control('opponent')).toHaveCount(0);
    await editor.language('cs');
    await expect(reminder).toContainText('Hráč 1 · Kai a Hráč 2 · Ada');
    await expectPageToFit(editor.page);
    await editor.control('undo').click();
    await expect(reminder).toContainText('(Hráč 1 · Kai)');
  });

  it.describe('Reserved stock @patch203', () => {
    // The base inventory occupies rows 0 through 34. Only 31 are editable.
    const goods = Object.entries(rttrVocabulary).filter(([, item]) => item.row < 35);
    const original = {
      ...Object.fromEntries(goods.map(([key]) => [key, '0'])),
      logs: '1',
      boards: '20',
    };
    const applied = Object.fromEntries(goods.map(([key]) => [key, '2']));

    /**
     * Compare the whole goods panel in one browser round trip per poll.
     * Field ids keep the check independent of the order on screen.
     * @param editor - The editor showing the reserved inventory.
     * @param expected - Displayed quantities keyed by stock identifier.
     * @returns A promise that resolves when all fields match the expected stock.
     */
    async function expectGoods(
      editor: EditorPage,
      expected: Record<string, string>,
    ): Promise<void> {
      const inputs = editor.page.locator('#goods input');
      await expect
        .poll(() =>
          inputs.evaluateAll((fields: HTMLInputElement[]) =>
            Object.fromEntries(fields.map((field) => [field.id, field.value])),
          ),
        )
        .toEqual(expected);
    }

    it.beforeEach(async ({ editor }) => {
      const { bytes } = rttrFixture({
        ...plain,
        // Logs precede boards in the goods array. Reserve one by raising only the visible counter.
        mutate: (raw, at) => raw.writeUInt32BE(1, at[1]! + 22 * 9),
      });
      await editor.load('Reserved.sav', bytes);
      await expect(editor.control('scope')).toHaveValue('all');
      await expect(editor.control('operation')).toHaveValue('set');
    });

    it('reports the two reserved boards before the single reserved log and rejects both invalid amounts', async ({
      editor,
    }) => {
      for (const amount of [0, 1]) {
        await editor.submitBatchAmount(amount);
        await expect(editor.control('bulk-error')).toContainText('Boards · The minimum is 2.');
        await expectGoods(editor, original);
        await expect(editor.control('undo')).toBeDisabled();
      }
    });

    it('corrects a rejected 1 to 2 in the same form and undoes the entire batch in one step', async ({
      editor,
    }) => {
      await editor.submitBatchAmount(1);
      await expect(editor.control('bulk-error')).toContainText('Boards · The minimum is 2.');
      const amount = editor.control('amount');
      await expect(amount).toHaveValue('1');
      await amount.fill('2');
      await expect(editor.control('bulk-preview')).toContainText('Set each of 31 items to 2.');
      await editor.control('apply').click();
      await expect(editor.control('bulk-error')).toHaveCount(0);
      await expectGoods(editor, applied);
      await editor.control('undo').click();
      await expectGoods(editor, original);
      await expect(editor.control('undo')).toBeDisabled();
    });
  });
});
