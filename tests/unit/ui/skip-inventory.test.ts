/** @jest-environment jsdom */
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/preact';
import { click, control, enter, openFixture, quantity } from './fixture';

it.each([
  { method: 'keyboard', visible: true, scrolls: 1 },
  { method: 'pointer', visible: false, scrolls: 0 },
])(
  'keeps the active inventory when a different row gets $method focus',
  async ({ visible, scrolls }) => {
    await openFixture();
    const row = control('row-5');
    // jsdom has no layout or input modality. Playwright checks the resulting position.
    jest
      .spyOn(row, 'matches')
      .mockImplementation((selector) => visible && selector === ':focus-visible');
    row.scrollIntoView = jest.fn();
    row.focus();
    expect(document.activeElement).toBe(row);
    expect(row.scrollIntoView).toHaveBeenCalledTimes(scrolls);
    expect(control('building')).toMatchObject({ value: '0' });
    expect(control('undo')).toMatchObject({ disabled: true });
  },
);

it('focuses the current inventory without replacing the last undo step', async () => {
  await openFixture();
  const shortcut = screen.getByRole('button', { name: 'Skip to inventory' });
  enter('boards', 300);
  click('row-5');
  expect(shortcut).toMatchObject({ type: 'button' });
  const url = window.location.href;
  fireEvent.click(shortcut);
  expect(window.location.href).toBe(url);
  expect(document.activeElement).toBe(quantity('privates'));
  expect(control('building')).toMatchObject({ value: '5' });
  click('undo');
  expect(control('building')).toMatchObject({ value: '0' });
  expect(quantity('boards').value).toBe('22');
  expect(control('undo')).toMatchObject({ disabled: true });
});
