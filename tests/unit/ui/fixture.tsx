import { jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/preact';
import type { BulkMode } from '../../../src/domain/BulkMode';
import * as transfer from '../../../src/files/transfer';
import type { Dictionary } from '../../../src/i18n/Dictionary';
import type { StockKey } from '../../../src/model/StockKey';
import { App } from '../../../src/ui/App';
import type { Control } from '../../e2e/support/Control';
import { createSave } from '../../fixtures/createSave';
import { pickedFile } from '../files/browserFixtures';

/**
 * Mount a fresh editor with a real codec and editing session. Substitute only
 * browser I/O so tests can control read completion, discard and download.
 * @returns Spies for inspecting the three operations outside the UI.
 * @example const { read } = mount();
 */
export function mount() {
  const read = jest.spyOn(transfer, 'readSave').mockImplementation(async () => createSave());
  const download = jest.spyOn(transfer, 'download').mockImplementation(() => undefined);
  const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false);
  render(<App />);
  return { read, download, confirm };
}

/**
 * Resolve a stable hook against the current render, including after a locale switch.
 * @param name - Control identifier shared with the browser scenarios.
 * @returns The single matching element.
 * @throws Error if the hook is missing or matches multiple elements.
 */
export function control(name: Control): HTMLElement {
  return screen.getByTestId(name);
}

/**
 * Activate a non-text control through its normal event handler.
 * @param name - Button, checkbox or SVG marker to activate.
 * @returns Nothing. Preact completes its synchronous render before returning.
 */
export function click(name: Control): void {
  fireEvent.click(control(name));
}

/**
 * Dispatch a change event with synthetic files. An empty selection models
 * closing the picker without choosing a file.
 * @param kind - Single file or folder input.
 * @param paths - Files in the order supplied by the operating system.
 * @returns Nothing. Callers await the resulting picker, editor or error.
 * @example pick('folder', 'SAVE/TRANS900.DAT', 'SAVE/MAILS900.DAT');
 */
export function pick(kind: 'file' | 'folder', ...paths: string[]): void {
  fireEvent.change(screen.getByTestId(kind), { target: { files: paths.map(pickedFile) } });
}

/**
 * Simulate selecting a file and supply its synthetic bytes through the read
 * spy. The application still parses the bytes and creates the document.
 * @param name - Basename of the initial file, including supported aliases.
 * @returns Browser spies once the first inventory is visible.
 */
export async function openFixture(name = 'TRANS900.DAT') {
  const io = mount();
  pick('file', name);
  await screen.findByTestId('editor');
  return io;
}

/**
 * Obtain a quantity for the currently selected building.
 * @param key - Stable resource or military rank key.
 * @returns The live input element for checking text, selection or validation.
 */
export function quantity(key: StockKey): HTMLInputElement {
  return screen.getByTestId<HTMLInputElement>('item-' + key);
}

/**
 * Complete one editing gesture through the visible inventory.
 * @param key - Resource or rank to edit at the current building.
 * @param values - Successive complete input values during one focus gesture.
 * @returns Nothing. Blur closes the undo group for the next interaction.
 * @example enter('boards', '1', '12', '123');
 */
export function enter(key: StockKey, ...values: (string | number)[]): void {
  const field = quantity(key);
  // Moving focus emits focusin and focusout as well as focus and blur.
  act(() => field.focus());
  for (const value of values) fireEvent.input(field, { target: { value: String(value) } });
  act(() => field.blur());
}

/**
 * Select an option by stored value, independent of the current translation.
 * @param name - Language, building, player or batch selector.
 * @param value - Raw option value in the form, including zero-based IDs.
 * @returns Nothing. The control retains the requested option on success.
 * @throws Error if the control cannot be found or the option is unavailable.
 */
export function choose(
  name:
    | 'language'
    | 'building'
    | 'player'
    | 'scope'
    | 'operation'
    | 'finder-player'
    | 'finder-scope'
    | 'finder-item',
  value: string,
): void {
  const field = screen.getByTestId<HTMLSelectElement>(name);
  fireEvent.change(field, { target: { value } });
  if (field.value !== value) throw new Error('Cannot select ' + value + ' in ' + name);
}

/**
 * Fill the bulk form without submitting, leaving its preview available.
 * @param group - Available inventory group, including RttR professions and add-ons.
 * @param mode - Increment existing quantities or replace them.
 * @param amount - Operand supplied as typed, including partial numbers.
 * @returns Nothing. The selected building's quantities stay unchanged.
 * @example previewBatch('army', 'add', 150);
 */
export function previewBatch(
  group: keyof Dictionary['groups'] | 'workers' | 'extras',
  mode: BulkMode,
  amount: string | number,
): void {
  choose('scope', group);
  choose('operation', mode);
  fireEvent.input(control('amount'), { target: { value: String(amount) } });
}

/**
 * Apply one batch through the form, whether it succeeds or fails validation.
 * @param group - Available inventory group, including RttR professions and add-ons.
 * @param mode - Increment existing quantities or replace them.
 * @param amount - Operand supplied as typed, including partial numbers.
 * @returns Nothing. Inspect the inputs or translated error after applying.
 * @example batch('army', 'add', 150);
 */
export function batch(
  group: keyof Dictionary['groups'] | 'workers' | 'extras',
  mode: BulkMode,
  amount: string | number,
): void {
  previewBatch(group, mode, amount);
  click('apply');
}

/**
 * Request an export, acknowledging the backup only on the first attempt.
 * Retrying must leave an existing acknowledgement checked.
 * @returns Nothing. Tests inspect the download spy or a localized error.
 */
export function downloadCopy(): void {
  if (!screen.getByTestId<HTMLInputElement>('agree').checked) click('agree');
  click('save');
}

/**
 * Dispatch the cancelable event that precedes top-level navigation. jsdom
 * exposes the listener's decision without showing a system dialog.
 * @returns True if the editor did not ask the browser for a warning.
 */
export function canLeave(): boolean {
  return window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
}
