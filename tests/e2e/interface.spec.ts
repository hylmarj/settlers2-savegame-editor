import metadata from '../../package.json' with { type: 'json' };
import { expect } from '@playwright/test';
import { dictionaries, languages } from '../../src/i18n/locale';
import { it } from './support/scenarios';
import { upload } from './support/inputFiles';
import { inventoryContract } from '../fixtures/inventoryContract';
import { createDenseSave } from '../fixtures/createDenseSave';
import { expectOptionsToFit, expectPageToFit } from './support/layout';
import type { EditorPage } from './support/EditorPage';

/**
 * Check the localized group and operation menus before editing. The same
 * selection must remain readable after every change of language.
 * @param editor - Editor open on the landing screen.
 * @returns A promise resolved after both pages have been checked.
 */
async function expectResponsiveWorkflow(editor: EditorPage): Promise<void> {
  await expect(editor.control('demo')).toBeVisible();
  await expectPageToFit(editor.page);
  await editor.load();
  await editor.planBatch('equipment', 'set', 1000);
  for (const language of ['en', 'ru', 'uk', 'de', 'pl', 'es', 'fr', 'cs'] as const) {
    if (language !== 'en') await editor.language(language);
    await expect(editor.control('bulk-preview')).toContainText(
      dictionaries[language].groups.equipment,
    );
    await expectOptionsToFit(editor.page, 'player', 'building', 'scope', 'operation');
    await expectPageToFit(editor.page);
  }
  const lines = await editor.page.locator('label[for="generals"]').evaluate((label) => {
    const range = document.createRange();
    range.selectNodeContents(label);
    return new Set(Array.from(range.getClientRects(), (rect) => rect.top)).size;
  });
  expect(lines, 'The Czech word Generálové should fit on one line').toBe(1);
  await editor.enter('generals', 9999);
  await editor.enter('boards', 30000);
  await expect(editor.control('changes')).toContainText('Prkna');
  await expectPageToFit(editor.page);
  await editor.control('agree').check();
  await expect(editor.control('save')).toBeEnabled();
}

it.describe('Translation and layout', () => {
  it('switches the landing screen and a live error without reloading the document', async ({
    editor,
  }) => {
    const root = editor.page.locator('html');
    await expect(root).toHaveAttribute('lang', 'en');
    await expect(editor.control('demo')).toHaveAccessibleName('Try an example');
    await editor.drop(upload('MAILS900.DAT', new Uint8Array(16)));
    const error = editor.control('error');
    await expect(error).toContainText('TRANS900.DAT');
    const picker = editor.control('language');
    await expect(picker.locator('option')).toHaveText([
      'English',
      'Čeština',
      'Русский',
      'Українська',
      'Deutsch',
      'Polski',
      'Español',
      'Français',
    ]);
    for (const locale of languages) {
      const t = dictionaries[locale];
      await editor.language(locale);
      await expect(picker).toHaveValue(locale);
      await expect(picker).toHaveAccessibleName(t.language);
      await expect(editor.page).toHaveTitle(t.pageTitle);
      await expect(editor.control('demo')).toHaveAccessibleName(t.example);
      await expect(error).toContainText(t.missing.messages);
      await expect(error).toContainText('TRANS900.DAT');
      await expectPageToFit(editor.page);
    }
  });

  it('distinguishes Czech help from the illustrated guide in the footer', async ({
    editor,
    page,
  }) => {
    await editor.language('cs');
    await expect(editor.control('help')).toHaveAccessibleName('Návod');
    const guide = page
      .locator('nav.resources')
      .getByRole('link', { name: 'Obrázkový průvodce', exact: true });
    await expect(guide).toHaveJSProperty('href', new URL('./guide/', page.url()).href);
    await expect(guide).toHaveAttribute('target', '_blank');
  });

  // Opening and closing the help dialog eight times under one timeout
  // makes a slow machine report a failure against an arbitrary language.
  for (const [locale, title, target] of [
    ['en', 'Version history', 'DOS filename'],
    ['cs', 'Historie verzí', 'Název souboru pro DOS'],
    ['ru', 'История версий', 'Имя файла для DOS'],
    ['uk', 'Історія версій', 'Назва файлу для DOS'],
    ['de', 'Versionsverlauf', 'DOS-Dateiname'],
    ['pl', 'Historia wersji', 'Nazwa pliku dla DOS'],
    ['es', 'Historial de versiones', 'Nombre del archivo para DOS'],
    ['fr', 'Historique des versions', 'Nom du fichier DOS'],
  ] as const) {
    it(`shows the current release and the exact DOS naming guidance in ${locale}`, async ({
      editor,
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await expect(page.locator('footer')).toContainText('v' + metadata.version);
      await editor.language(locale);
      await editor.control('help').click();
      const help = page.getByRole('dialog');
      await expect(help).toContainText(target);
      await expect(help).toContainText('.sav');
      await expect(help).toContainText(dictionaries[locale].posts.help);
      await expect(help).toContainText(dictionaries[locale].postBatch.help);
      await expect(help).toContainText(dictionaries[locale].helpNoStorage);
      await expect(help).toContainText(dictionaries[locale].helpHeadquarters);
      await expect(help).toContainText('(2)');
      const history = editor.control('history');
      const summary = history.locator('summary');
      await expect(summary).toHaveText(title);
      await summary.click();
      await expect(history.locator('dt')).toHaveText([
        metadata.version,
        '2.2.0',
        '2.1.1',
        '2.1.0',
        '2.0.3',
        '2.0.2',
        '2.0.1',
        '2.0.0',
        '1.2.0',
        '1.1.6',
        '1.1.5',
        '1.1.4',
        '1.1.3',
        '1.1.2',
        '1.1.1',
        '1.1.0',
        '1.0.0',
      ]);
      const notes = dictionaries[locale].history;
      await expect(history.locator('dd')).toHaveText([
        notes.current,
        notes.batches,
        notes.emptyMap,
        notes.military,
        notes.storageHelp,
        notes.warehouseNames,
        notes.review,
        notes.dualFormat,
        notes.links,
        notes.languages,
        notes.drop,
        notes.layout,
        notes.retry,
        notes.inventory,
        notes.addition,
        notes.previous,
        notes.initial,
      ]);
      expect(
        await help.evaluate((element) => element.scrollWidth - element.clientWidth),
      ).toBeLessThanOrEqual(1);
      await summary.click();
      await editor.control('close').click();
      await expect(help).toBeHidden();
    });
  }

  it('takes the player to a hidden invalid field without clipping the Czech error label', async ({
    loaded,
    page,
  }) => {
    await loaded.language('cs');
    await loaded.enter('boards', '');
    for (const width of [1061, 768, 320]) {
      await page.setViewportSize({ width, height: 640 });
      await expect(loaded.control('row-0')).toContainText('Opravit');
      await expectPageToFit(page);
    }
    await loaded.control('edits-0').click();
    await loaded.selectMarker(5);
    await loaded.control('first-invalid').click();
    await expect(loaded.quantity('boards')).toBeFocused();
    await expect(loaded.quantity('boards')).toBeInViewport({ ratio: 0.95 });
    await expect(loaded.control('building')).toHaveValue('0');
    await loaded.enter('boards', 23);
    await expect(loaded.control('first-invalid')).toBeHidden();
  });

  it('keeps all four inventory errors readable in Russian and Ukrainian', async ({
    loaded,
    page,
  }) => {
    for (const item of ['logs', 'boards', 'stones', 'generals'] as const) {
      await loaded.enter(item, '');
    }
    const cells = loaded.control('row-0').locator('.snapshot > span');
    for (const locale of ['ru', 'uk'] as const) {
      await loaded.language(locale);
      await expect(cells).toHaveText(Array<string>(4).fill(dictionaries[locale].fix));
      for (const width of [320, 390, 768, 941, 1061, 1440]) {
        await page.setViewportSize({ width, height: 680 });
        await expectPageToFit(page);
      }
    }
  });

  it('keeps the fifth demo building fully visible when a language changes row height', async ({
    editor,
    page,
  }) => {
    await page.setViewportSize({ width: 1348, height: 926 });
    await editor.control('demo').click();
    // Map numbers start at one. Use the actual fifth pin rather than the fifth storage record.
    await page.locator('.directory button').nth(4).waitFor();
    await editor.selectMarker(5);
    for (const code of ['uk', 'en', 'ru', 'de', 'pl', 'es', 'fr', 'cs', 'en'] as const) {
      await editor.language(code);
      await expect(editor.control('row-5')).toHaveAttribute('aria-pressed', 'true');
      await expect(editor.control('row-5').locator('.pin')).toHaveText('5');
      await editor.expectRowInDirectory(5);
      const broken = await editor.control('undo').evaluate((button) => {
        const node = button.lastChild!;
        const range = document.createRange();
        return Array.from(node.textContent!.matchAll(/\S+/g), (match) => {
          range.setStart(node, match.index);
          range.setEnd(node, match.index + match[0].length);
          return range.getClientRects().length;
        });
      });
      expect(
        broken.every((lines) => lines === 1),
        code,
      ).toBe(true);
    }
  });

  // Each browser checks the full list in every language. A separate context
  // per locale keeps the 61 accessibility queries within one test budget.
  for (const [index, locale] of languages.entries()) {
    it(`updates all 61 accessible field names when switching to ${locale}`, async ({ loaded }) => {
      // Preserve the previous language transition, including a return to English.
      const previous = languages[(index + languages.length - 1) % languages.length]!;
      if (previous !== 'en') await loaded.language(previous);
      await loaded.language(locale);
      for (const [item, , labels] of inventoryContract) {
        await expect(loaded.quantity(item)).toHaveAccessibleName(labels[locale]);
      }
    });
  }

  it('translates a live workspace while preserving edits, invalid input and history @smoke', async ({
    loaded,
  }) => {
    const root = loaded.page.locator('html');
    const validation = loaded.control('invalid').getByRole('alert');
    const jump = loaded.control('first-invalid');
    const english = 'Fix the highlighted quantities before downloading.';
    await expect(root).toHaveAttribute('lang', 'en');
    await loaded.selectMarker(5);
    await loaded.enter('boards', 1800);
    await loaded.enter('generals', 10000);
    await expect(validation).toBeVisible();
    await expect(validation).toHaveText(english);
    await expect(jump).toHaveAccessibleName('Go to first invalid quantity');
    await loaded.language('cs');
    await expect(root).toHaveAttribute('lang', 'cs');
    await expect(loaded.control('player')).toHaveValue('1');
    await expect(loaded.control('building')).toHaveValue('5');
    await expect(loaded.control('row-5')).toContainText('Přístav');
    await expect(loaded.control('marker-5')).toHaveAccessibleName(
      '5 · Hráč 2 · Soupeř · Přístav 1 (62, 42)',
    );
    await expect(loaded.quantity('boards')).toHaveAccessibleDescription('Původně 8');
    await expect(loaded.quantity('generals')).toHaveAccessibleDescription(
      /^Zadej celé číslo od 0 do 9\s999\. Původně 4$/,
    );
    await expect(loaded.control('operation')).toContainText('Přičíst');
    await expect(loaded.control('save')).toContainText('Stáhnout');
    await expect(loaded.control('changes')).toContainText('Prkna');
    await expect(loaded.quantity('generals')).toHaveAccessibleName('Generálové');
    await expect(loaded.quantity('generals')).toHaveValue('10000');
    await expect(validation).toBeVisible();
    await expect(validation).toHaveText('Před stažením oprav označené počty.');
    await expect(jump).toHaveAccessibleName('Přejít na první chybný údaj');

    await loaded.language('en');
    await expect(root).toHaveAttribute('lang', 'en');
    await expect(validation).toHaveText(english);
    await expect(jump).toHaveAccessibleName('Go to first invalid quantity');
    await expect(loaded.control('row-5')).toContainText('Harbor');
    await expect(loaded.control('marker-5')).toHaveAccessibleName(
      '5 · Player 2 · Opponent · Harbor 1 (62, 42)',
    );
    await expect(loaded.quantity('boards')).toHaveAccessibleDescription('Original 8');
    await expect(loaded.quantity('generals')).toHaveAccessibleDescription(
      'Enter a whole number from 0 to 9,999. Original 4',
    );
    await expect(loaded.control('changes')).toContainText('Boards');
    await expect(loaded.control('save')).toContainText('Download');
    await loaded.control('undo').click();
    await expect(loaded.quantity('generals')).toHaveValue('4');
    await expect(loaded.quantity('generals')).toHaveAccessibleDescription('Original 4');
    await expect(loaded.quantity('boards')).toHaveValue('1800');
    await expect(validation).toBeHidden();
  });

  it('fits the default browser viewport from import to export @smoke', async ({ editor }) => {
    await expectResponsiveWorkflow(editor);
  });

  it('shows the full French HQ and its coordinates even with wide glyphs', async ({ loaded }) => {
    await loaded.language('fr');
    const building = loaded.control('building');
    await expect(building.locator('option:checked')).toHaveText('1 · Quartier général (14, 30)');
    // A compact system font can hide the regression on a developer machine.
    // The local monospace fallback exercises wider glyphs without a network font.
    await loaded.page.addStyleTag({
      content:
        '.location select { font-family: monospace; } .batch select { font-family: "DejaVu Sans", sans-serif; }',
    });
    for (const width of [320, 701, 941]) {
      await loaded.page.setViewportSize({ width, height: 850 });
      await expectOptionsToFit(loaded.page, 'building', 'scope');
      await expectPageToFit(loaded.page);
    }
  });

  for (const width of [320, 360, 390, 768, 941, 1024, 1061, 1121, 1440]) {
    it(`keeps both screens usable at ${width} CSS pixels`, async ({ editor }) => {
      await editor.page.setViewportSize({ width, height: 850 });
      await expectResponsiveWorkflow(editor);
    });
  }
});

it.describe('Map navigation', () => {
  it('reveals a selected harbor at maximum zoom in a 200-building game', async ({
    editor,
    hasTouch,
  }) => {
    await editor.page.setViewportSize({ width: 360, height: 800 });
    await editor.load('TRANS900.DAT', createDenseSave());
    const viewport = editor.control('map-viewport');
    const marker = editor.control('marker-199');
    const zoom = editor.control('zoom-in');
    await expect(editor.control('zoom-out')).toBeDisabled();
    for (let step = 0; step < 3; step++) {
      if (hasTouch) await zoom.tap();
      else await zoom.press('Enter');
    }
    await expect(zoom).toBeDisabled();
    await editor.control('player').selectOption('7');
    await editor.control('building').selectOption('199');
    await expect(marker).toHaveAttribute('aria-pressed', 'true');
    await editor.expectRowInDirectory(199);
    await expect(editor.quantity('logs')).toHaveValue('200');
    await expect(viewport).toHaveAttribute('tabindex', '0');
    // Compare against the map, independent of the page's vertical scroll.
    const pin = await marker.boundingBox();
    const frame = await viewport.boundingBox();
    if (!pin || !frame) throw new Error('The active marker or map has no visible bounds');
    expect(Math.min(pin.width, pin.height)).toBeGreaterThanOrEqual(40);
    expect(pin.x).toBeGreaterThanOrEqual(frame.x - 1);
    expect(pin.y).toBeGreaterThanOrEqual(frame.y - 1);
    expect(pin.x + pin.width).toBeLessThanOrEqual(frame.x + frame.width + 1);
    expect(pin.y + pin.height).toBeLessThanOrEqual(frame.y + frame.height + 1);
    await expectPageToFit(editor.page);

    await editor.control('zoom-out').click();
    await expect(zoom).toBeEnabled();
    await editor.control('zoom-reset').click();
    await expect(editor.control('zoom-out')).toBeDisabled();
    await expect(editor.control('building')).toHaveValue('199');
    expect(await viewport.evaluate((view) => [view.scrollLeft, view.scrollTop])).toEqual([0, 0]);
  });
});
