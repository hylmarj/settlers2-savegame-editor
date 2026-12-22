/** @jest-environment jsdom */
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor, within } from '@testing-library/preact';
import { cs } from '../../../src/i18n/cs';
import { en } from '../../../src/i18n/en';
import { batch, choose, click, control, enter, openFixture, quantity } from './fixture';

/**
 * Read the three visible counters in the order shown next to the export.
 * Test values stay below 1,000 to avoid parsing localized separators.
 * @returns Counts of changes, buildings and players.
 */
function scope(): number[] {
  return Array.from(control('review-scope').querySelectorAll('b'), (node) =>
    Number(node.textContent),
  );
}

/**
 * Change every item at headquarters and select a pristine warehouse. The
 * next edit crosses the threshold for collapsing inactive groups.
 * @returns Nothing. Exactly 36 changes are ready for review.
 */
function fillHeadquarters(): void {
  batch('all', 'set', 75);
  batch('army', 'set', 50);
  click('row-3');
}

beforeEach(async () => {
  await openFixture();
});

describe('Grouped review', () => {
  it('counts unique buildings and players after adding or undoing edits', () => {
    expect(scope()).toEqual([0, 0, 0]);
    expect(control('changes').textContent).toContain(en.blank);
    click('agree');
    enter('boards', 1234);
    enter('logs', 5678);
    click('row-3');
    enter('boards', 1234);
    expect(scope()).toEqual([3, 2, 1]);
    expect(screen.queryByTestId('opponent')).toBeNull();
    click('marker-5');
    enter('generals', 99);
    expect(scope()).toEqual([4, 3, 2]);
    expect(control('opponent').textContent).toContain(en.opposing);
    expect(control('agree')).toMatchObject({ checked: true });
    expect(control('save')).toMatchObject({ disabled: false });
    choose('language', 'cs');
    expect(scope()).toEqual([4, 3, 2]);
    for (const label of [cs.changes, cs.editedBuildings, cs.editedPlayers])
      expect(control('review-scope').textContent).toContain(label);
    expect(screen.getByRole('link', { name: cs.changes + ' (4)' }).getAttribute('href')).toBe(
      '#review',
    );
    click('undo');
    expect(scope()).toEqual([3, 2, 1]);
    expect(screen.queryByTestId('edits-5')).toBeNull();
    expect(screen.queryByTestId('opponent')).toBeNull();
  });

  it('collapses an inactive inventory above 36 changes and reopens its items on demand', async () => {
    fillHeadquarters();
    const hq = control('edits-0');
    expect(scope()).toEqual([36, 1, 1]);
    expect(hq.getAttribute('aria-expanded')).toBe('true');
    enter('logs', 42);
    expect(scope()).toEqual([37, 2, 1]);
    expect(hq.getAttribute('aria-expanded')).toBe('false');
    expect(control('edits-3').getAttribute('aria-expanded')).toBe('true');
    const changes = within(control('changes'));
    expect(changes.queryByText(en.items.generals)).toBeNull();
    click('edits-0');
    expect(hq.getAttribute('aria-expanded')).toBe('true');
    choose('language', 'cs');
    expect(hq.getAttribute('aria-label')).toContain(cs.reviewGroup);
    fireEvent.click(changes.getByText(cs.items.generals));
    await waitFor(() => expect(document.activeElement).toBe(quantity('generals')));
    expect(control('building')).toMatchObject({ value: '0' });
    expect(quantity('generals').value).toBe('50');
    expect(control('edits-3').getAttribute('aria-expanded')).toBe('false');
  });

  it('keeps focus out of another inventory if the player switches before the next frame', () => {
    enter('boards', '');
    click('row-3');
    const frame = jest.spyOn(window, 'requestAnimationFrame').mockReturnValueOnce(1);
    click('first-invalid');
    expect(control('building')).toMatchObject({ value: '0' });
    click('row-5');
    frame.mock.calls[0]![0](0);
    expect(document.activeElement).not.toBe(quantity('boards'));
    expect(control('building')).toMatchObject({ value: '5' });
  });

  it('visits invalid inventories in review order even after their groups are collapsed', async () => {
    click('row-5');
    enter('generals', '10000');
    click('row-3');
    enter('boards', '');
    click('row-0');
    click('edits-3');
    click('edits-5');
    expect(control('edits-3').getAttribute('aria-expanded')).toBe('false');
    expect(control('edits-5').getAttribute('aria-expanded')).toBe('false');
    click('first-invalid');
    await waitFor(() => expect(document.activeElement).toBe(quantity('boards')));
    expect(control('building')).toMatchObject({ value: '3' });
    enter('boards', 17);
    choose('language', 'cs');
    expect(control('first-invalid').textContent).toBe('Přejít na první chybný údaj');
    click('first-invalid');
    await waitFor(() => expect(document.activeElement).toBe(quantity('generals')));
    expect(control('player')).toMatchObject({ value: '1' });
    expect(control('building')).toMatchObject({ value: '5' });
    enter('generals', 40);
    expect(screen.queryByTestId('first-invalid')).toBeNull();
    expect(scope()).toEqual([1, 1, 1]);
  });

  it('keeps an invalid inactive group visible and marks it even after manual collapse', () => {
    fillHeadquarters();
    enter('boards', '');
    click('row-4');
    expect(scope()).toEqual([37, 2, 1]);
    const warehouse = control('edits-3');
    expect(warehouse.getAttribute('aria-expanded')).toBe('true');
    click('edits-3');
    expect(warehouse.getAttribute('aria-expanded')).toBe('false');
    expect(warehouse.textContent).toContain(en.fix);
    expect(control('invalid').textContent).toContain(en.invalid);
    expect(control('save')).toMatchObject({ disabled: true });
    click('undo');
    expect(screen.queryByTestId('invalid')).toBeNull();
    expect(control('edits-0').getAttribute('aria-expanded')).toBe('true');
  });
});
