import { readFile } from 'node:fs/promises';
import { expect, type Download, type FileChooser, type Locator, type Page } from '@playwright/test';
import type { BulkMode } from '../../../src/domain/BulkMode';
import type { groups } from '../../../src/model/groups';
import type { StockKey } from '../../../src/model/StockKey';
import type { Language } from '../../../src/i18n/Language';
import type { Control } from './Control';
import { upload } from './inputFiles';

/**
 * Browser driver for one page. It exposes user operations and keeps interaction
 * details here so the scenarios can state the expected business outcomes.
 */
export class EditorPage {
  /**
   * Attach to an isolated Playwright context.
   * @param page - Browser page belonging to this test.
   */
  constructor(readonly page: Page) {}

  /**
   * Look up a control without depending on localized text or the CSS layout.
   * @param name - Stable public test hook.
   * @returns Live locator that survives a language or player change.
   */
  control(name: Control): Locator {
    return this.page.getByTestId(name);
  }

  /**
   * Submit a single recruitment, removal or change of rank.
   * @param field - Existing soldier row or the recruitment menu.
   * @param value - Rank code, or -1 to remove an existing soldier.
   * @returns A promise resolved after the explicit confirmation.
   */
  async editSoldier(field: 'post-add' | `post-rank-${number}`, value: string): Promise<void> {
    await this.control(field).selectOption(value);
    await this.control(field === 'post-add' ? 'post-add-confirm' : 'post-rank-confirm').click();
  }

  /**
   * Switch through the native picker and wait for the document language to match.
   * @param code - Language code selected independently of the visible caption.
   * @returns A promise resolved once the localized view has committed.
   */
  async language(code: Language): Promise<void> {
    // Selecting an option programmatically can leave focus on the last form button.
    // Start from the picker as a keyboard user would before dispatching change.
    await this.control('language').focus();
    await this.control('language').selectOption(code);
    await expect(this.page.locator('html')).toHaveAttribute('lang', code);
  }

  /**
   * Address a quantity by its semantic key, including military ranks.
   * @param key - Stable key used across all locales.
   * @returns The editable field for the currently selected building.
   */
  quantity(key: StockKey): Locator {
    return this.page.getByTestId('item-' + key);
  }

  /**
   * Trigger the file picker from a visible button, covering the wiring between
   * the button and the hidden input. Register the waiter before the click.
   * @param name - English action label visible on the initial screen.
   * @returns The native chooser opened by this button.
   */
  async choose(name: 'Open save' | 'Open folder'): Promise<FileChooser> {
    const [chooser] = await Promise.all([
      this.page.waitForEvent('filechooser'),
      this.page.getByRole('button', { name, exact: true }).click(),
    ]);
    return chooser;
  }

  /**
   * Open a real folder on a fresh page. Require both the picker operation
   * and the new slot. A visible row cannot hide a late picker failure.
   * @param directory - Absolute folder path created for this test.
   * @param filename - A top-level save expected in the resulting picker.
   * @returns A promise resolved once the chooser finishes and the slot appears.
   */
  async openDirectory(directory: string, filename: string): Promise<void> {
    const slot = this.control(`slot-${filename}`);
    await expect(slot).toHaveCount(0);
    const chooser = await this.choose('Open folder');
    await Promise.all([chooser.setFiles(directory), expect(slot).toBeVisible()]);
  }

  /**
   * Check the synthetic SAVE directory from saveDirectory. Its nested backup
   * and mail file must be absent. The second slot has a distinct board count,
   * so changing the heading without reading the selected file cannot pass.
   * @returns A promise resolved once the second slot and its contents match.
   */
  async selectSecondSlot(): Promise<void> {
    await expect(this.control('slot-MAILS900.DAT')).toHaveCount(0);
    await expect(this.control('slot-TRANS902.DAT')).toHaveCount(0);
    await this.control('slot-TRANS901.DAT').click();
    await expect(this.control('filename')).toHaveText('TRANS901.DAT');
    await expect(this.quantity('boards')).toHaveValue('321');
  }

  /**
   * Exercise native discard confirmation without leaving an unhandled dialog
   * blocking the browser. Always answer before inspecting the prompt.
   * @param action - Operation expected to request confirmation once.
   * @param decision - Accept to lose the draft or dismiss to keep editing.
   * @returns The actual prompt, suitable for checking the active translation.
   */
  async answerDiscard(
    action: () => Promise<void>,
    decision: 'accept' | 'dismiss',
  ): Promise<string> {
    const answer = this.page.waitForEvent('dialog').then(async (dialog) => {
      await dialog[decision]();
      expect(dialog.type()).toBe('confirm');
      return dialog.message();
    });
    const [message] = await Promise.all([answer, action()]);
    return message;
  }

  /**
   * Load one file through the native input. Wait for the asynchronous read to
   * finish on either the expected document or an error screen before checking
   * the exact filename and the first editable inventory. A different document
   * can still be on screen when the file input changes.
   * @param name - Input filename including any browser-generated suffix.
   * @param bytes - Optional file body for reimporting a download.
   * @returns A promise resolved when an inventory can be edited.
   */
  async load(name = 'TRANS900.DAT', bytes?: Uint8Array): Promise<void> {
    await this.control('file').setInputFiles(upload(name, bytes));
    await this.expectDocument(name);
  }

  /**
   * Wait for a file choice to finish before checking positive or negative inventory assertions.
   * @param name - Exact basename shown in the source banner.
   * @returns A promise resolved only after a valid document has replaced the loading screen.
   */
  async expectDocument(name: string): Promise<void> {
    const filename = this.control('filename');
    const error = this.control('error');
    await filename.filter({ hasText: name }).or(error).first().waitFor();
    expect(await error.allTextContents(), 'File import errors').toEqual([]);
    await expect(filename).toHaveText(name);
    await expect(this.quantity('boards')).toBeEditable();
  }

  /**
   * Fill one quantity and blur it to close a single undo gesture.
   * @param item - Item or rank to edit.
   * @param value - Number, or literal invalid text for a validation test.
   * @returns A promise resolved after the field loses focus.
   */
  async enter(item: StockKey, value: number | string): Promise<void> {
    const field = this.quantity(item);
    await field.fill(String(value));
    await field.blur();
  }

  /**
   * Replace the whole number through native key events so the browser records
   * its own undo step. Programmatic value assignment can mask this defect.
   * @param item - Quantity whose editing history should be exercised.
   * @param value - Complete decimal number typed one key at a time.
   * @returns A promise resolved once the field contains the requested text.
   */
  async typeQuantity(item: StockKey, value: number): Promise<void> {
    const field = this.quantity(item);
    await field.click();
    await field.press('ControlOrMeta+a');
    await field.pressSequentially(String(value));
    await expect(field).toHaveValue(String(value));
  }

  /**
   * Choose a building from the map, independent of display order.
   * @param id - Storage index in the test fixture.
   * @returns A promise resolved when the selector follows the map.
   */
  async selectMarker(id: number): Promise<void> {
    await this.control(`marker-${id}`).click();
    await expect(this.control('building')).toHaveValue(String(id));
  }

  /**
   * Check a row against the scrollable directory. A keyboard target can
   * differ from the selected building. The page viewport is checked separately.
   * @param id - Storage record whose row must fit inside the list.
   * @returns A promise that resolves when the row fits the list with one pixel of rounding.
   */
  async expectRowInDirectory(id: number): Promise<void> {
    const row = this.control(`row-${id}`);
    await expect
      .poll(() =>
        row.evaluate((element) => {
          const bounds = element.getBoundingClientRect();
          const directory = element.parentElement!.getBoundingClientRect();
          return Math.max(directory.top - bounds.top, bounds.bottom - directory.bottom);
        }),
      )
      .toBeLessThanOrEqual(1);
  }

  /**
   * Fill the batch controls without applying the operation, allowing inspection
   * of the selected target, preview and original inventory.
   * @param scope - Target item group in the current building.
   * @param mode - Overwrite stock or add a delta.
   * @param count - Number per inventory item.
   * @returns A promise resolved after filling the final input.
   */
  async planBatch(
    scope: keyof typeof groups | 'workers' | 'extras',
    mode: BulkMode,
    count: number,
  ): Promise<void> {
    await this.control('scope').selectOption(scope);
    await this.control('operation').selectOption(mode);
    await this.control('amount').fill(String(count));
  }

  /**
   * Submit another value without reselecting a group or discarding form feedback.
   * @param count - New quantity for the current scope and operation.
   * @returns A promise resolved after the form receives the submission.
   */
  async submitBatchAmount(count: number): Promise<void> {
    await this.control('amount').fill(String(count));
    await this.control('apply').click();
  }

  /**
   * Apply one batch through the same controls used by the player.
   * @param scope - Target item group in the current building.
   * @param mode - Overwrite stock or add a delta.
   * @param count - Number per inventory item.
   * @returns A promise resolved after dispatching the change.
   */
  async batch(
    scope: keyof typeof groups | 'workers' | 'extras',
    mode: BulkMode,
    count: number,
  ): Promise<void> {
    await this.planBatch(scope, mode, count);
    await this.control('apply').click();
  }

  /**
   * Check all three counters in the order displayed alongside the export action.
   * @param edits - Number of changed fields across the document.
   * @param buildings - Number of buildings with at least one change.
   * @param players - Number of owners with at least one change.
   * @returns A promise resolved once the visible counters match.
   */
  async expectScope(edits: number, buildings: number, players: number): Promise<void> {
    const scope = this.control('review-scope');
    await expect(scope).toBeVisible();
    const language = await this.page.locator('html').getAttribute('lang');
    const format = new Intl.NumberFormat(language ?? 'en');
    await expect(scope.locator('b')).toHaveText([edits, buildings, players].map(format.format));
  }

  /**
   * Capture the browser's download event without assuming a saved file exists.
   * @returns The download handle, including one refused by the browser.
   */
  async requestDownload(): Promise<Download> {
    await this.control('agree').check();
    const [download] = await Promise.all([
      this.page.waitForEvent('download'),
      this.control('save').click(),
    ]);
    return download;
  }

  /**
   * Read a completed file without telling the editor the player received it.
   * @param expected - Independently constructed expected file including untouched bytes.
   * @param expectedName - DOS filename the game expects for this slot.
   * @returns The complete downloaded file, suitable for byte comparison or reimport.
   * @throws If the browser rejects the download or no local path exists.
   */
  async verifyCopy(expected: Buffer, expectedName = 'TRANS900.DAT'): Promise<Buffer> {
    await expect(this.control('export-name')).toContainText(expectedName);
    const download = await this.requestDownload();
    expect(download.suggestedFilename()).toBe(expectedName);
    const path = await download.path();
    if (!path) throw new Error('The browser did not provide a download file');
    const output = await readFile(path);
    expect(output.byteLength).toBe(expected.byteLength);
    expect(
      output.findIndex((byte, i) => byte !== expected[i]),
      'First mismatched byte offset',
    ).toBe(-1);
    return output;
  }

  /**
   * Confirm receipt only after verifying the exported file outside the editor.
   * @returns A promise resolved after the prepared revision is acknowledged.
   */
  async confirmCopy(): Promise<void> {
    await expect(this.control('prepared')).toBeVisible();
    await expect(this.control('confirmed')).toBeHidden();
    // The new receipt changes the page height. On mobile WebKit a pending
    // scroll can move the button between pointerdown and pointerup.
    const receipt = this.control('confirm-saved');
    await receipt.evaluate((button) =>
      button.scrollIntoView({ block: 'center', behavior: 'instant' }),
    );
    await expect(receipt).toBeInViewport({ ratio: 0.99 });
    await receipt.click();
    await expect(this.control('confirmed')).toBeVisible();
    await expect(this.control('confirm-saved')).toBeHidden();
  }

  /**
   * Download, verify the filename and every byte, then acknowledge receipt.
   * @param expected - Complete expected result, including unchanged bytes.
   * @param expectedName - DOS filename expected for the current slot.
   * @returns The verified file for use in subsequent import checks.
   */
  async download(expected: Buffer, expectedName = 'TRANS900.DAT'): Promise<Buffer> {
    const output = await this.verifyCopy(expected, expectedName);
    await this.confirmCopy();
    return output;
  }

  /**
   * Dispatch one cancelable drop through the document listener. Check delivery
   * separately from the screen that the caller expects the editor to render.
   * @param files - Synthetic uploads in the order supplied by the user.
   * @returns A promise resolved once the editor has claimed the original event.
   * @throws If the browser loses a file or the page ignores the drop.
   */
  async drop(...files: ReturnType<typeof upload>[]): Promise<void> {
    const payloads = files.map(({ name, mimeType, buffer }) => ({
      name,
      mimeType,
      contents: buffer.toString('base64'),
    }));
    const result = await this.page.evaluate((uploads) => {
      const transfer = new DataTransfer();
      for (const { name, mimeType, contents } of uploads) {
        const bytes = Uint8Array.from(atob(contents), (c) => c.charCodeAt(0));
        transfer.items.add(new File([bytes], name, { type: mimeType }));
      }
      const event = new DragEvent('drop', {
        bubbles: true,
        cancelable: true,
        dataTransfer: transfer,
      });
      const names = Array.from(event.dataTransfer?.files ?? [], (file) => file.name);
      document.dispatchEvent(event);
      return { names, handled: event.defaultPrevented };
    }, payloads);
    expect(result.names, 'Files delivered by the browser').toEqual(files.map((file) => file.name));
    expect(result.handled, 'The editor must prevent the default action on a file drop').toBe(true);
  }
}
