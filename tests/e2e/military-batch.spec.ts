import { expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { openSave } from '../../src/core/openSave';
import { dictionaries } from '../../src/i18n/locale';
import type { PostOperation } from '../../src/domain/PostOperation';
import { goldMilitaryFixture } from '../fixtures/goldMilitary';
import { armorDelivery, militaryFixture } from '../fixtures/rttrMilitary';
import type { EditorPage } from './support/EditorPage';
import { expectPageToFit, expectVisibleFocus } from './support/layout';
import { it } from './support/scenarios';

/**
 * Open a new military batch. With a player filter the scope must already be
 * locked to that player. Otherwise always choose a scope explicitly.
 * @param editor - Open standalone military workspace.
 * @param action - Value of a real action option, independent of its translation.
 * @param owner - Explicit consent for one player or every visible player.
 * @param rank - Optional recruitment rank.
 * @returns A promise resolved once the live preview appears.
 */
async function propose(
  editor: EditorPage,
  action: PostOperation,
  owner?: number | 'all',
  rank?: number,
) {
  await editor.control('post-batch').click();
  const scope = editor.control('batch-owner');
  if (owner === undefined) await expect(scope).toBeDisabled();
  else await scope.selectOption(String(owner));
  await editor.control('batch-action').selectOption(action);
  if (rank !== undefined) await editor.control('batch-rank').selectOption(String(rank));
  await expect(editor.control('batch-preview')).toBeVisible();
}

/**
 * The preview reports three mutually exclusive outcomes. Check all of them
 * before accepting any edit, including when a filter has no matches.
 * @param editor - Standalone workspace with an open batch.
 * @param changed - Number of posts receiving a new revision.
 * @param units - Number of affected people, switches or pieces of stock.
 * @param unchanged - Eligible posts already at the target.
 * @param restricted - Protected posts skipped as a whole.
 * @returns A promise resolved when all counts match the fixture.
 */
async function counts(
  editor: EditorPage,
  changed: number,
  units: number,
  unchanged = 0,
  restricted = 0,
) {
  const selected = changed + unchanged + restricted;
  const values = { selected, changed, unchanged, restricted, units };
  for (const field of ['selected', 'changed', 'unchanged', 'restricted', 'units'] as const) {
    await expect(editor.control(`batch-${field}`)).toHaveText(String(values[field]));
  }
}

/**
 * Read the actual browser download rather than exporting a second copy in Node.
 * @param editor - Document with a pending change and no prior download.
 * @returns Both inventories and garrisons reopened from the delivered bytes.
 */
async function reopened(editor: EditorPage) {
  const download = await editor.requestDownload();
  const bytes = await readFile(await download.path());
  await editor.confirmCopy();
  return openSave(bytes).world;
}

it.describe('Offline military batches @military', () => {
  it.use({ localFile: true });
  it('keeps a confirmed batch when Enter repeats on the undo button', async ({ editor, page }) => {
    await editor.load('TRANS900.DAT', goldMilitaryFixture().bytes);
    await editor.control('mode-military').click();
    await editor.control('post-type').selectOption('watchtower');
    await propose(editor, 'fillCoins', 'all');
    await editor.control('batch-apply').focus();
    const undo = editor.control('batch-undo');
    await page.keyboard.down('Enter');
    try {
      await expect(undo).toBeFocused();
      await page.keyboard.down('Enter');
    } finally {
      await page.keyboard.up('Enter');
    }
    await expect(undo).toBeFocused();
    await expect(editor.control('coin-total')).toHaveText('4 / 4');
    await page.keyboard.press('Enter');
    await expect(editor.control('coin-total')).toHaveText('2 / 4');
    await expect(undo).toHaveCount(0);
    await expect(editor.control('post-batch')).toBeFocused();
  });

  it('requires an explicit owner and scopes Gold edits to the filtered posts', async ({
    editor,
  }) => {
    await editor.load('TRANS900.DAT', goldMilitaryFixture().bytes);
    await editor.control('mode-military').click();
    await expect(editor.control('armor-panel')).toHaveCount(0);
    await editor.control('post-batch').click();
    await expect(editor.control('batch-action').locator('[value="fillArmor"]')).toHaveCount(0);
    await editor.control('batch-action').selectOption('fillCoins');
    await expect(editor.control('batch-owner')).toHaveValue('');
    await expect(editor.control('batch-apply')).toHaveCount(0);
    await editor.control('batch-owner').selectOption('all');
    await counts(editor, 3, 6, 1);
    await editor.control('post-owner').selectOption('0');
    await expect(editor.control('batch-apply')).toHaveCount(0);
    await propose(editor, 'fillCoins');
    await counts(editor, 2, 5, 1);
    await editor.control('post-type').selectOption('watchtower');
    await counts(editor, 1, 2);
    await editor.control('batch-apply').click();
    await expect(editor.control('coin-total')).toHaveText('4 / 4');
    const world = await reopened(editor);
    expect(world.military!.map((post) => post.coins)).toEqual([0, 1, 4, 3]);
  });

  it('restores every Gold post in one undo even after the filter empties', async ({ editor }) => {
    await editor.load('TRANS900.DAT', goldMilitaryFixture().bytes);
    await editor.enter('boards', 93);
    await editor.control('mode-military').click();
    await editor.control('filter-blocked').click();
    await propose(editor, 'enableCoins', 'all');
    await counts(editor, 2, 2);
    await editor.control('batch-apply').click();
    await expect(editor.control('post-results')).toHaveText('0 / 4');
    await expect(editor.control('opponent')).toBeVisible();
    await propose(editor, 'addCoin', 0);
    await counts(editor, 0, 0);
    await expect(editor.control('batch-apply')).toBeDisabled();
    await editor.control('undo').click();
    await expect(editor.control('post-results')).toHaveText('2 / 4');
    await expect(editor.control('opponent')).toHaveCount(0);
    await editor.expectScope(1, 1, 1);
    await editor.control('mode-storage').click();
    await expect(editor.quantity('boards')).toHaveValue('93');
  });

  it('returns to the batch control after undoing the last two Gold matches by keyboard', async ({
    editor,
  }) => {
    await editor.load('TRANS900.DAT', goldMilitaryFixture().bytes);
    await editor.enter('boards', 93);
    await editor.control('mode-military').click();
    await editor.control('filter-blocked').click();
    await propose(editor, 'enableCoins', 'all');
    await expect(editor.control('batch-row-5')).toContainText('Coin deliveries Off → On');
    await editor.control('batch-apply').press('Enter');
    await expectVisibleFocus(editor.control('batch-undo'));
    await expect(editor.control('batch-receipt')).toContainText('Buildings changed · 2 / 2');
    await expect(editor.control('post-results')).toHaveText('0 / 4');
    await editor.page.keyboard.press('Enter');
    await expectVisibleFocus(editor.control('post-batch'));
    await expect(editor.control('batch-undo')).toHaveCount(0);
    await expect(editor.control('batch-receipt')).toHaveText('Batch undone.');
    await expect(editor.control('post-results')).toHaveText('2 / 4');
    await editor.expectScope(1, 1, 1);
    await editor.control('mode-storage').click();
    await expect(editor.quantity('boards')).toHaveValue('93');
  });

  it('distinguishes filling vacant beds from retraining the existing RttR garrison', async ({
    editor,
  }) => {
    await editor.load('Team.sav', militaryFixture().bytes);
    await editor.enter('boards', 91);
    await editor.control('mode-military').click();
    await propose(editor, 'fillRanks', 1, 3);
    await counts(editor, 2, 13);
    await editor.control('batch-apply').click();
    await propose(editor, 'generals', 1);
    await counts(editor, 2, 15);
    await editor.control('batch-apply').click();
    await editor.control('post-24').click();
    await expect(editor.control('post-ranks').locator('b')).toHaveText(['0', '0', '0', '0', '9']);
    await editor.control('undo').click();
    const world = await reopened(editor);
    expect(world.buildings.some((b) => b.stock.boards === 91)).toBe(true);
    expect(world.military!.map((post) => post.ranks)).toEqual([
      [1, 0, 0, 0, 0],
      [1, 0, 0, 0, 0],
      [1, 0, 0, 5, 0],
      [1, 0, 0, 8, 0],
    ]);
  });

  it('filters by coin deliveries even when armor deliveries use the opposite setting', async ({
    editor,
  }) => {
    await editor.load('Deliveries.sav', militaryFixture({ leather: true }).bytes);
    await editor.control('mode-military').click();
    await editor.control('post-owner').selectOption('0');
    await editor.control('post-21').click();
    await expect(editor.control('post-delivery')).toBeChecked();
    await expect(editor.control('post-armor-delivery')).not.toBeChecked();
    await editor.control('post-22').click();
    await editor.control('post-delivery').uncheck();
    await editor.control('post-armor-delivery').check();

    const filter = editor.control('filter-blocked');
    await expect(filter).toHaveAccessibleName('Coin deliveries off');
    await filter.click();
    await expect(editor.control('post-21')).toHaveCount(0);
    await expect(editor.control('post-22')).toBeVisible();
    await propose(editor, 'disableArmor');
    await counts(editor, 1, 1);
    await editor.control('batch-apply').click();
    await expect(editor.control('post-armor-delivery')).not.toBeChecked();
    await editor.control('undo').click();
    await expect(editor.control('post-armor-delivery')).toBeChecked();
    await expect(editor.control('post-delivery')).not.toBeChecked();
  });

  it('combines individual armor, coin and filtered armor edits in one RttR download', async ({
    editor,
  }) => {
    await editor.load('Leather.sav', militaryFixture({ version: 14, packed: true }).bytes);
    await editor.control('mode-military').click();
    await editor.control('post-24').click();
    await editor.control('post-armor').selectOption('3');
    await editor.control('post-armor-delivery').check();
    await editor.control('post-coins').selectOption('5');
    await expect(editor.control('armor-total')).toHaveText('3 / 6');
    await editor.control('post-owner').selectOption('0');
    await propose(editor, 'fillArmor');
    await counts(editor, 2, 3);
    await editor.control('batch-apply').click();
    await propose(editor, 'enableArmor');
    await counts(editor, 2, 2);
    await editor.control('batch-apply').click();
    const world = await reopened(editor);
    expect(
      world.military!.map(({ coins, armor, acceptsArmor }) => [coins, armor, acceptsArmor]),
    ).toEqual([
      [0, 1, true],
      [0, 2, true],
      [0, 0, false],
      [5, 3, true],
    ]);
  });

  it('reserves the slot for an incoming suit and skips the locked armor switch', async ({
    editor,
  }) => {
    await editor.load('Convoy.sav', armorDelivery());
    await editor.control('mode-military').click();
    await editor.control('post-22').click();
    await expect(editor.control('ordered-armor')).toHaveText('1');
    await expect(editor.control('armor-limit')).toHaveText('1');
    await expect(editor.control('post-armor').locator('option')).toHaveText(['0', '1']);
    await expect(editor.control('post-armor-delivery')).toHaveCount(0);
    await propose(editor, 'disableArmor', 0);
    await counts(editor, 0, 0, 1, 1);
    await expect(editor.control('batch-apply')).toBeDisabled();
    await expect(editor.control('batch-row-21')).toContainText('Armor deliveries Off');
    await expect(editor.control('batch-row-22')).toContainText('Armor on order 1');
    await expect(editor.control('batch-row-22')).toContainText(dictionaries.en.posts.lockArmor);
    await expect(editor.control('batch-row-23')).toHaveCount(0);
    await editor.control('batch-action').selectOption('fillArmor');
    await expect(editor.control('batch-row-22')).toContainText('Spare armor 0 → 1');
    await counts(editor, 2, 2);
    await editor.control('batch-apply').click();
    await expect(editor.control('armor-total')).toHaveText('1 / 2');
    const world = await reopened(editor);
    expect(world.military![1]).toMatchObject({ armor: 1, incomingArmor: 1, acceptsArmor: true });
  });

  it('keeps equipped privates when filling beds and skips incompatible rank conversions', async ({
    editor,
  }) => {
    const { raw, offsets, encode } = militaryFixture();
    // In v15 a passive soldier starts 21 bytes after the military header.
    raw[offsets[0]! + 21 + 35] = 1;
    await editor.load('Resident.sav', encode(raw));
    await editor.control('mode-military').click();
    await editor.control('post-21').click();
    await expect(editor.control('armor-equipped')).toHaveText('1 / 1');
    await propose(editor, 'fillRanks', 0, 4);
    await counts(editor, 2, 3);
    await editor.control('batch-apply').click();
    await expect(editor.control('armor-equipped')).toHaveText('1 / 2');
    await propose(editor, 'generals', 0);
    await counts(editor, 1, 1, 0, 1);
    await editor.control('batch-apply').click();
    const world = await reopened(editor);
    expect(world.military![0]).toMatchObject({
      ranks: [1, 0, 0, 0, 1],
      armoredRanks: [1, 0, 0, 0, 0],
    });
    expect(world.military![1]!.ranks).toEqual([0, 0, 0, 0, 3]);
  });

  it('preserves the selected action and rank at 320 pixels when switching languages', async ({
    editor,
  }) => {
    await editor.page.setViewportSize({ width: 320, height: 800 });
    await editor.load('Narrow.sav', militaryFixture().bytes);
    await editor.control('mode-military').click();
    await propose(editor, 'addSoldier', 0, 2);
    for (const language of ['de', 'fr', 'pl', 'ru', 'uk', 'es', 'cs', 'en'] as const) {
      await editor.language(language);
      await expect(editor.control('batch-action')).toHaveValue('addSoldier');
      await expect(editor.control('batch-preview')).toContainText(
        dictionaries[language].postBatch.addSoldier,
      );
      await expect(editor.control('armor-panel')).toContainText(
        dictionaries[language].postBatch.equipped,
      );
      await expect(editor.control('batch-rank')).toHaveValue('2');
      await expect(editor.control('batch-changed')).toHaveText('2');
      await expectPageToFit(editor.page);
    }
    await editor.control('batch-apply').click();
    await expect(editor.control('post-ranks').locator('b')).toHaveText(['1', '0', '1', '0', '0']);
    await expect(editor.control('batch-receipt')).toContainText('Sergeants');
    await expectPageToFit(editor.page);
    await editor.control('post-coins').selectOption('1');
    await expect(editor.control('batch-undo')).toHaveCount(0);
  });

  it('forgets all-player consent when a different save has the same name and player slots', async ({
    editor,
  }) => {
    const name = 'Campaign.sav';
    await editor.load(name, militaryFixture().bytes);
    await editor.control('mode-military').click();
    await expect(editor.control('armor-panel')).toBeVisible();
    await propose(editor, 'fillCoins', 'all');
    await expect(editor.control('batch-apply')).toBeEnabled();

    // A name-based component key cannot tell these documents apart.
    await editor.load(name, militaryFixture({ leather: false }).bytes);
    await expect(editor.control('mode-storage')).toHaveAttribute('aria-pressed', 'true');
    await editor.control('mode-military').click();
    await expect(editor.control('armor-panel')).toHaveCount(0);
    await expect(editor.control('post-batch')).toHaveAttribute('aria-expanded', 'false');
    await editor.control('post-batch').click();
    await expect(editor.control('batch-owner')).toHaveValue('');
    await expect(editor.control('batch-action')).toHaveValue('');
    await expect(editor.control('batch-action').locator('[value="fillArmor"]')).toHaveCount(0);
    await expect(editor.control('batch-apply')).toHaveCount(0);
    await expect(editor.control('undo')).toBeDisabled();
  });
});
