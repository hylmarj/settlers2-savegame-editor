/** @jest-environment jsdom */
import { describe, expect, it } from '@jest/globals';
import { act, fireEvent, screen, waitFor } from '@testing-library/preact';
import { TextDecoder } from 'node:util';
import { reserveFixture } from '../../fixtures/goldHeadquarters';
import { rttrFixture } from '../../fixtures/rttr';
import { choose, click, control, mount, openFixture, pick, quantity } from './fixture';

Object.defineProperty(globalThis, 'TextDecoder', { value: TextDecoder, configurable: true });

/**
 * Read the current quantity after any rerender rather than caching a row
 * that may have been replaced by a different search result.
 * @param id - Stable inventory number from the test save.
 * @returns The visible quantity input for that row.
 */
function field(id: number): HTMLInputElement {
  return screen.getByTestId<HTMLInputElement>('finder-quantity-' + id);
}

describe('Comparing one item across stores', () => {
  it('restores only the visible rows and keeps their recovery in one undo step', async () => {
    await openFixture();
    click('mode-find');
    expect(control('finder-total').textContent).toBe('39');
    click('finder-add-0-1');
    click('finder-add-3-10');
    click('finder-add-4-100');
    choose('finder-scope', 'warehouse');
    expect(control('finder-total').textContent).toBe('127');
    click('finder-restore');
    expect(control('finder-total').textContent).toBe('17');
    click('undo');
    expect(field(4).value).toBe('100');
    expect(field(3).value).toBe('27');
    choose('finder-scope', 'all');
    expect(field(0).value).toBe('23');
    choose('finder-player', '1');
    expect(control('finder-total').textContent).toBe('56');
    choose('finder-scope', 'harbor');
    expect(field(5).value).toBe('8');
    choose('finder-player', '0');
    expect(control('finder-total').textContent).toBe('150');
  });
  it('keeps an active query stable through language changes and skips focus during composition', async () => {
    await openFixture();
    choose('language', 'cs');
    click('mode-find');
    const search = control('finder-search');
    act(() => search.focus());
    fireEvent.input(search, { target: { value: 'pr' } });
    expect((control('finder-item') as HTMLSelectElement).value).toBe('boards');
    choose('language', 'en');
    expect(field(0).value).toBe('22');
    fireEvent.keyDown(search, { key: 'Enter', isComposing: true });
    expect(document.activeElement).toBe(search);
    fireEvent.keyDown(search, { key: 'Enter' });
    expect(document.activeElement).toBe(field(0));
    fireEvent.keyDown(field(0), { key: 'ArrowDown' });
    fireEvent.input(field(0), { target: { value: '30000' } });
    expect((control('finder-add-0-1') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.keyDown(field(0), { key: 'Escape' });
    expect(field(0).value).toBe('22');
    expect([field(0).selectionStart, field(0).selectionEnd]).toEqual([0, 2]);
    act(() => field(0).blur());
    fireEvent.input(search, { target: { value: 'xyz-not-an-item' } });
    expect((control('finder-item') as HTMLSelectElement).disabled).toBe(true);
    fireEvent.keyDown(search, { key: ' ' });
    fireEvent.keyDown(search, { key: 'Enter' });
    fireEvent.input(search, { target: { value: '' } });
    choose('finder-item', 'boards');
    expect(field(3).value).toBe('17');
  });
  it.each([
    { id: 4, hide: true, original: '0', target: 'search' },
    { id: 4, hide: false, original: '0', target: 'quantity' },
    { id: 3, hide: true, original: '17', target: 'quantity' },
  ])(
    'returns focus to $target after restoring $original with hide zeros set to $hide',
    async ({ id, hide, original, target }) => {
      await openFixture();
      click('mode-find');
      const search = control('finder-search');
      fireEvent.input(search, { target: { value: 'boards' } });
      fireEvent.input(field(id), { target: { value: '11' } });
      if (hide) click('finder-hide');
      act(() => field(id).focus());
      fireEvent.keyDown(field(id), { key: 'Escape' });
      expect(control('finder-total').textContent).toBe('39');
      if (target === 'search') {
        expect(screen.queryByTestId('finder-row-' + id)).toBeNull();
        expect(document.activeElement).toBe(search);
        click('finder-hide');
      } else {
        expect(document.activeElement).toBe(field(id));
        expect([field(id).selectionStart, field(id).selectionEnd]).toEqual([0, original.length]);
      }
      expect(field(id).value).toBe(original);
    },
  );
  it('hides unchanged zeros and keeps any edited zero reachable', async () => {
    await openFixture();
    click('mode-find');
    fireEvent.input(field(3), { target: { value: '0' } });
    click('finder-hide');
    expect(field(3).value).toBe('0');
    expect(screen.queryByTestId('finder-row-4')).toBeNull();
    click('finder-chip-coins');
    expect(screen.queryAllByTestId(/^finder-row-/)).toHaveLength(0);
    click('finder-hide');
    expect(field(4).value).toBe('0');
    click('finder-chip-generals');
    fireEvent.click(control('finder-row-3').querySelector('button')!);
    await waitFor(() => expect(document.activeElement).toBe(quantity('generals')));
    expect(quantity('generals').value).toBe('1');
  });
  it('explains Gold HQ reserve changes without counting them as free soldiers', async () => {
    mount().read.mockResolvedValueOnce(reserveFixture().bytes);
    pick('file', 'TRANS900.DAT');
    await screen.findByTestId('editor');
    click('mode-find');
    click('finder-chip-generals');
    expect(control('finder-row-0').textContent).toContain('Reserve 0 / 1');
    click('finder-add-0-10');
    expect(field(0).value).toBe('10');
    expect(control('finder-row-0').textContent).toContain('0 → 1 / 1');
  });
  it('refuses to total invalid entries and connects the first error to the exact original field', async () => {
    mount().read.mockResolvedValueOnce(rttrFixture({ packed: false, leather: true }).bytes);
    pick('file', 'Island.sav');
    await screen.findByTestId('editor');
    click('mode-find');
    expect(control('finder-row-3').textContent).toContain('Available 18');
    click('finder-add-3-100');
    expect(control('finder-row-3').textContent).toContain('Available 118');
    fireEvent.input(field(3), { target: { value: '1' } });
    expect(field(3).getAttribute('aria-invalid')).toBe('true');
    expect(control('finder-total').textContent).not.toMatch(/^\d+$/);
    expect((control('finder-add-3-1') as HTMLButtonElement).disabled).toBe(true);
    choose('finder-player', '1');
    click('first-invalid');
    await waitFor(() => expect(document.activeElement).toBe(quantity('boards')));
    expect(quantity('boards').value).toBe('1');
  });
});
