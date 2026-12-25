import { expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { openSave } from '../../src/core/openSave';
import { militaryFixture } from '../fixtures/rttrMilitary';
import { goldMilitaryFixture, goldMilitaryLayout } from '../fixtures/goldMilitary';
import { goldHeadquartersFixture } from '../fixtures/goldHeadquarters';
import { it } from './support/scenarios';
import type { EditorPage } from './support/EditorPage';
import { expectPageToFit, expectOptionsToFit } from './support/layout';
import { expectedWatchtowerCopy } from './support/expectedWatchtowerCopy';

/**
 * Check storage before entering the military workspace. The combined export
 * scenario can now edit boards without an extra trip to the military map.
 * @param editor - Fresh standalone application under test.
 * @param gold - Optional DOS fixture or a copy downloaded earlier in the test.
 * @returns A promise resolved with storage selected and military pins absent.
 */
async function openStorage(editor: EditorPage, gold?: Uint8Array) {
  if (gold) await editor.load('TRANS900.DAT', gold);
  else await editor.load('Orders.sav', militaryFixture({ packed: false }).bytes);
  await expect(editor.control('mode-storage')).toHaveAttribute('aria-pressed', 'true');
  await expect(editor.control(gold ? 'marker-5' : 'marker-21')).toHaveCount(0);
}

/**
 * Start in storage and switch explicitly, even on mobile. No example save or
 * network service participates in the offline workflow.
 * @param editor - Fresh standalone application under test.
 * @param gold - Optional DOS fixture or a copy downloaded earlier in the test.
 * @returns A promise resolved when all four posts are loaded on the separate map.
 */
async function openPosts(editor: EditorPage, gold?: Uint8Array) {
  await openStorage(editor, gold);
  await editor.control('mode-military').click();
  await expect(editor.control('post-results')).toHaveText('4 / 4');
}

it.describe('Offline military buildings @military', () => {
  it.use({ localFile: true });
  // Each round trip opens two documents, crosses both maps and verifies
  // a native download. Allow 60 s for both documents together. Single imports,
  // assertions, browser actions and the zero-retry policy keep their defaults.
  it.describe('Export and reimport', () => {
    it.describe.configure({ timeout: 60_000 });
    it('downloads one copy with inventory, garrison, coin and delivery changes', async ({
      editor,
    }) => {
      await openStorage(editor);
      await editor.enter('boards', 48);
      await editor.control('mode-military').click();
      await expect(editor.control('post-results')).toHaveText('4 / 4');
      await editor.control('post-24').click();
      await editor.control('post-coins').selectOption('3');
      await editor.control('post-delivery').uncheck();
      await editor.control('post-add').selectOption('4');
      await editor.control('post-rank-0').selectOption('1');
      await editor.expectScope(6, 2, 2);
      const download = await editor.requestDownload();
      expect(download.suggestedFilename()).toBe('Orders-edited.sav');
      const copy = await readFile((await download.path())!);
      const saved = openSave(copy);
      expect(saved.world.military?.find((post) => post.id === 24)).toMatchObject({
        coins: 3,
        acceptsCoins: false,
        present: 2,
        ranks: [0, 1, 0, 0, 1],
      });
      await editor.confirmCopy();
      await editor.load('copy.sav', copy);
      await expect(editor.quantity('boards')).toHaveValue('48');
      await editor.control('mode-military').click();
      await editor.control('post-24').click();
      await expect(editor.control('post-total')).toHaveText('2 / 9');
      await expect(editor.control('coin-total')).toHaveText('3 / 6');
      await expect(editor.control('post-delivery')).not.toBeChecked();
    });
    it('writes one Gold file with the exact headquarters, watchtower and player changes', async ({
      editor,
    }) => {
      const { bytes } = goldMilitaryFixture();
      await editor.load('TRANS900(2).DAT', bytes);
      await editor.enter('boards', 48);
      await editor.control('mode-military').click();
      await editor.control('marker-5').click();
      await editor.control('post-rank-0').selectOption('0');
      await editor.control('post-add').selectOption('4');
      await editor.control('post-coins').selectOption('3');
      await editor.control('post-delivery').check();
      await editor.expectScope(6, 2, 1);
      const copy = await editor.download(expectedWatchtowerCopy(bytes));
      await openPosts(editor, copy);
      await editor.control('post-5').click();
      await expect(editor.control('post-total')).toHaveText('5 / 6');
      await expect(editor.control('post-ranks').locator('b')).toHaveText(['1', '0', '0', '2', '2']);
      await expect(editor.control('coin-total')).toHaveText('3 / 4');
      await expect(editor.control('post-delivery')).toBeChecked();
      await editor.control('mode-storage').click();
      await expect(editor.quantity('boards')).toHaveValue('48');
    });
    it('keeps two RttR headquarters and a guardhouse separate through undo and reimport', async ({
      editor,
    }) => {
      const { bytes } = militaryFixture({ secondHeadquarters: true });
      await editor.load('Twin.sav', bytes);
      await expect(editor.control('building')).toHaveValue('1');
      await editor.enter('boards', 51);
      await editor.control('row-4').click();
      await editor.enter('boards', 8);
      await editor.control('mode-military').click();
      await editor.control('post-22').click();
      await editor.control('post-coins').selectOption('2');
      await editor.control('post-add').selectOption('4');

      // Undo must follow the latest action even when the other map is open.
      await editor.control('mode-storage').click();
      await editor.control('undo').click();
      await expect(editor.control('post-total')).toHaveText('1 / 3');
      await expect(editor.control('post-coins')).toHaveValue('2');
      await editor.control('post-add').selectOption('3');
      await editor.expectScope(4, 3, 1);
      await expect(editor.control('edits-1')).toContainText('Headquarters 1');
      await expect(editor.control('edits-4')).toContainText('Headquarters 2');

      const download = await editor.requestDownload();
      const copy = await readFile((await download.path())!);
      await editor.confirmCopy();
      await editor.load('Twin-edited.sav', copy);
      // The third HQ belongs to the computer and must retain its original stock.
      await expect(editor.control('building')).toHaveValue('1');
      await expect(editor.quantity('boards')).toHaveValue('51');
      for (const [id, boards] of [
        [4, 8],
        [6, 20],
      ] as const) {
        await editor.control(`row-${id}`).click();
        await expect(editor.quantity('boards')).toHaveValue(String(boards));
      }
      await editor.control('mode-military').click();
      await editor.control('post-22').click();
      await expect(editor.control('post-ranks').locator('b')).toHaveText(['1', '0', '0', '1', '0']);
      await expect(editor.control('coin-total')).toHaveText('2 / 2');
    });

    it('keeps both Gold headquarters separate from a post sharing the second inventory id', async ({
      editor,
      page,
    }) => {
      const { bytes, inventories, guardhouse, player } = goldHeadquartersFixture();
      await editor.load('TRANS900(2).DAT', bytes);
      await expect(editor.control('building').locator('option')).toHaveText([
        '1 · Headquarters 1 (18, 18)',
        '2 · Headquarters 2 (66, 50)',
      ]);
      await expect(editor.control('row-0').locator('strong')).toHaveText('Headquarters 1');
      await expect(editor.control('row-2').locator('strong')).toHaveText('Headquarters 2');
      await editor.enter('boards', 101);
      await editor.control('marker-2').click();
      await expect(editor.control('bulk-target')).toContainText('Headquarters 2 (66, 50)');
      await editor.enter('boards', 202);
      await editor.control('mode-military').click();
      await editor.control('post-coins').selectOption('1');
      await editor.expectScope(3, 3, 1);
      await editor.language('cs');
      await expect(editor.control('edits-0')).toContainText('Velitelství 1 (18, 18)');
      await expect(editor.control('edits-2')).toContainText('Velitelství 2 (66, 50)');
      await expect(editor.control('review-post-2')).toContainText('Strážnice (46, 36)');
      await editor.control('mode-storage').click();
      await expect(editor.control('building')).toHaveValue('2');
      await expect(editor.control('marker-2')).toHaveAccessibleName(/Velitelství 2/);
      await expect(page.locator('a[href="#review"]')).toHaveText('Změny (3)');

      const expected = Buffer.from(bytes);
      expected.writeUInt16LE(101, inventories + 2);
      expected.writeUInt16LE(202, inventories + 2 * 141 + 2);
      expected[guardhouse + 16] = 1;
      expected.writeUInt16LE(5, player + 226);
      expected.writeUInt16LE(241, player + 258);
      const copy = await editor.download(expected);
      await editor.load('TRANS900.DAT', copy);
      await expect(editor.quantity('boards')).toHaveValue('101');
      await editor.control('row-2').click();
      await expect(editor.quantity('boards')).toHaveValue('202');
      await editor.control('mode-military').click();
      await expect(editor.control('post-coins')).toHaveValue('1');
    });
  });

  it('keeps focus on a changed post and undoes changes across the two maps', async ({ editor }) => {
    await openPosts(editor);
    await editor.control('filter-empty').click();
    await editor.control('marker-22').click();
    await expect(editor.control('post-22')).toHaveAttribute('aria-pressed', 'true');
    await editor.control('post-coins').selectOption('1');
    await expect(editor.control('marker-22')).toHaveCount(0);
    await expect(editor.control('post-coins')).toHaveValue('1');
    await editor.control('mode-storage').click();
    await editor.enter('boards', 65);
    await editor.control('review-post-22').click();
    await expect(editor.control('post-22')).toHaveAttribute('aria-pressed', 'true');
    await editor.control('undo').click();
    await expect(editor.control('mode-storage')).toHaveAttribute('aria-pressed', 'true');
    await editor.control('undo').click();
    await expect(editor.control('post-coins')).toHaveValue('0');
    await expect(editor.control('undo')).toBeDisabled();
  });
  it('counts reserved places and attributes a captured Gold fortress to its current owner', async ({
    editor,
  }) => {
    await openPosts(editor, goldMilitaryFixture().bytes);
    await editor.control('post-owner').selectOption('0');
    await editor.control('post-type').selectOption('fortress');
    await editor.control('filter-vacant').click();
    await expect(editor.control('post-results')).toHaveText('1 / 4');
    await expect(editor.control('marker-2')).toBeVisible();
    await expect(editor.control('post-total')).toHaveText('7 / 9');
    await editor.control('filter-empty').click();
    await expect(editor.control('post-empty')).toBeVisible();
    await editor.control('filter-empty').click();
    await editor.control('post-add').selectOption('4');
    await expect(editor.control('post-total')).toHaveText('8 / 9');
    await expect(editor.control('post-add')).toHaveCount(0);
    await expect(editor.control('post-empty')).toBeVisible();
    await expect(editor.control('army-change-0')).toHaveText('+1');
    await expect(editor.control('opponent')).toHaveCount(0);
    await editor.control('clear-posts').click();
    await editor.control('filter-blocked').click();
    await expect(editor.control('post-results')).toHaveText('2 / 4');
    await editor.control('post-1').click();
    await editor.control('post-coins').selectOption('2');
    await editor.expectScope(2, 2, 2);
    await expect(editor.control('opponent')).toBeVisible();
    await editor.control('mode-storage').click();
    await expect(editor.quantity('privates')).toBeEditable();
  });
  it('shows a Gold post with an unrecognized delivery flag without offering edits', async ({
    editor,
  }) => {
    const { bytes } = goldMilitaryFixture();
    bytes[goldMilitaryLayout.structures + 4 * 28 + 8] = 0xff;
    await openPosts(editor, bytes);
    await expect(editor.control('post-lock')).toBeVisible();
    await expect(editor.control('post-lock')).toContainText(
      'The editor cannot verify the coin delivery setting for this post.',
    );
    await expect(editor.control('post-total')).toHaveText('1 / 2');
    for (const id of ['post-coins', 'post-delivery', 'post-add', 'post-rank-0'] as const)
      await expect(editor.control(id)).toHaveCount(0);
    await editor.control('post-5').click();
    await expect(editor.control('post-rank-0')).toBeEnabled();
    await expect(editor.control('post-lock')).toHaveCount(0);
  });
  it('releases the Gold coin slot and restores it only when the original request fits', async ({
    editor,
  }) => {
    await openPosts(editor, goldMilitaryFixture().bytes);
    const toggle = editor.control('post-delivery');
    const hint = editor.control('post-orders-hint');
    await expect(toggle).toHaveAccessibleDescription(/awaiting dispatch/);
    await expect(editor.control('post-coins').locator('option')).toHaveCount(1);
    await toggle.uncheck();
    await editor.expectScope(1, 1, 1);
    await expect(editor.control('changes')).toContainText('Coins on order 1 → 0');
    await editor.control('post-coins').selectOption('1');
    await expect(toggle).toBeDisabled();
    await editor.language('cs');
    await expect(hint).toContainText('sniž počet mincí nejvýše na 0');
    await editor.control('undo').click();
    await toggle.check();
    await editor.expectScope(0, 0, 0);
    await expect(editor.control('ordered-coins')).toHaveText('1');
  });
  it('keeps the Gold rank names, coin switch and coin filter localized at 320 pixels', async ({
    editor,
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await openPosts(editor, goldMilitaryFixture().bytes);
    await editor.control('post-5').click();
    // Independent labels for DOS soldier row 1. Several RttR catalogs use a different rank.
    for (const [language, rank, delivery, filter] of [
      ['cs', 'Svobodníci', 'Příjem mincí', 'Příjem mincí vypnutý'],
      ['de', 'Obergefreite', 'Münzzufuhr', 'Münzzufuhr aus'],
      [
        'fr',
        'Soldats de première classe',
        'Livraison de pièces',
        'Livraisons de pièces désactivées',
      ],
      ['pl', 'Starsi szeregowi', 'Dostawy monet', 'Dostawy monet wyłączone'],
      ['ru', 'Ефрейторы', 'Доставка монет', 'Доставка монет отключена'],
      ['uk', 'Старші солдати', 'Доставка монет', 'Доставку монет вимкнено'],
      ['es', 'Soldados de primera', 'Entrega de monedas', 'Entregas de monedas desactivadas'],
      ['en', 'Privates first class', 'Coin deliveries', 'Coin deliveries off'],
    ] as const) {
      await editor.language(language);
      await expect(editor.control('post-rank-0').locator('option:checked')).toHaveText(rank);
      await expect(editor.control('post-delivery')).toHaveAccessibleName(delivery);
      await expect(editor.control('filter-blocked')).toHaveAccessibleName(filter);
      await expectOptionsToFit(page, 'post-rank-0');
      await expectPageToFit(page);
    }
  });
  it('moves from the skip button to a military pin using the keyboard', async ({
    editor,
    page,
  }) => {
    await openPosts(editor);
    const skip = page.locator('.military-atlas .skip-stock');
    await skip.press('Tab');
    await expect(editor.control('marker-21')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(editor.control('marker-22')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(editor.control('post-22')).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    await expect(editor.control('post-23')).toHaveAttribute('aria-pressed', 'true');
    await skip.press('Enter');
    await expect(editor.control('post-details')).toBeFocused();
  });
  it('shows long filter names and rank labels at the wide layout breakpoint', async ({
    editor,
    page,
  }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await openPosts(editor);
    await editor.control('post-type').selectOption('watchtower');
    await editor.control('post-add').selectOption('1');
    for (const language of ['ru', 'uk', 'es', 'de', 'fr', 'cs', 'pl', 'en'] as const) {
      await editor.language(language);
      await expectOptionsToFit(
        page,
        'post-owner',
        'post-type',
        'post-rank-0',
        'post-rank-1',
        'post-add',
      );
    }
  });
  for (const width of [320, 941]) {
    it(`fits the military map and translated roster at ${width} CSS pixels`, async ({ editor }) => {
      await editor.page.setViewportSize({ width, height: 800 });
      await openPosts(editor);
      await editor.control('post-24').click();
      await editor.control('post-add').selectOption('3');
      for (const language of ['cs', 'de', 'fr', 'pl', 'ru', 'uk', 'es', 'en'] as const) {
        await editor.language(language);
        await expectPageToFit(editor.page);
        await expectOptionsToFit(editor.page, 'post-rank-0', 'post-rank-1');
        const rows = editor.page.locator('.post-row');
        expect(
          await rows.evaluateAll((posts) =>
            posts.every((post) => post.scrollHeight <= post.clientHeight + 1),
          ),
        ).toBe(true);
        await expect(editor.control('post-total')).toHaveText('2 / 9');
      }
    });
  }
});
