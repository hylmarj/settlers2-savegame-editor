/** @jest-environment jsdom */
import { beforeEach, describe, expect, it } from '@jest/globals';
import { screen, within } from '@testing-library/preact';
import { choose, click, control, enter, openFixture } from './fixture';

/**
 * Distribute an increase over two warehouses without reaching the local
 * warning threshold in either. The second warehouse starts with no soldiers.
 * @param second - Increase in the second warehouse after adding 600 to the first.
 * @returns Nothing. The second warehouse remains selected for further edits.
 */
function splitIncrease(second: number): void {
  click('row-3');
  enter('officers', 600);
  click('row-4');
  enter('generals', second);
}

beforeEach(async () => {
  await openFixture();
});

describe('Player army changes in the export review', () => {
  it.each([
    { second: 400, total: '+1,000', warn: false },
    { second: 401, total: '+1,001', warn: true },
    { second: 600, total: '+1,200', warn: true },
  ])('reviews a split increase of $total without blocking download', ({ second, total, warn }) => {
    splitIncrease(second);
    expect(screen.queryByTestId('large')).toBeNull();
    expect(control('army-change-0').textContent).toBe(total);
    expect(screen.queryByTestId('army-growth-warning-0') !== null).toBe(warn);
    expect(screen.queryByTestId('army-growth-indicator') !== null).toBe(warn);
    expect(control('save').getAttribute('aria-describedby')).toBe(warn ? 'army-growth' : null);
    click('agree');
    expect(control('save')).toMatchObject({ disabled: false });
    click('undo');
    expect(control('army-change-0').textContent).toBe('+600');
    expect(screen.queryByTestId('army-growth-warning-0')).toBeNull();
    expect(screen.queryByTestId('army-growth-indicator')).toBeNull();
    expect(control('save').hasAttribute('aria-describedby')).toBe(false);
  });

  it('keeps the active warning for one owner while repairing a different army in Czech', () => {
    splitIncrease(600);
    click('row-5');
    enter('privates', '');
    expect(control('army-change-1').textContent).toBe('Fix');
    expect(control('army-growth-warning-0').textContent).toContain('1,000');
    choose('language', 'cs');
    const review = within(screen.getByRole('region', { name: 'Změna počtu vojáků' }));
    expect(review.getByText('Hráč 1 · Ty')).toBeDefined();
    expect(review.getByText('Hráč 2 · Soupeř')).toBeDefined();
    expect(control('army-change-0').textContent).toBe('+1\u00a0200');
    expect(control('army-growth-warning-0').textContent).toContain('1\u00a0000');
    expect(control('army-change-1').textContent).toBe('Opravit');
    enter('privates', 1);
    expect(control('army-change-1').textContent).toBe('-5');
    expect(screen.queryByTestId('army-growth-warning-1')).toBeNull();
    click('reset');
    expect(screen.queryByTestId('army-change-1')).toBeNull();
    expect(control('army-change-0').textContent).toBe('+1\u00a0200');
  });

  it('keeps one advisory until the last player falls below the threshold', () => {
    splitIncrease(600);
    click('row-5');
    enter('generals', 1500);
    expect(control('army-growth-warning-0')).toBeDefined();
    expect(control('army-growth-warning-1')).toBeDefined();
    expect(control('army-growth-indicator').textContent).toBe('Army growth > 1,000');
    choose('language', 'cs');
    enter('generals', '');
    expect(screen.queryByTestId('army-growth-warning-1')).toBeNull();
    expect(control('army-growth-indicator').textContent).toBe('Nárůst armády > 1\u00a0000');
    click('row-4');
    click('reset');
    expect(control('army-change-1').textContent).toBe('Opravit');
    expect(screen.queryByTestId('army-growth-indicator')).toBeNull();
    click('undo');
    expect(control('army-growth-indicator')).toBeDefined();
  });

  it('warns at download when only the last owner exceeds the threshold', () => {
    enter('generals', 1);
    click('row-5');
    enter('generals', 1500);
    const heading = control('army-growth-indicator');
    const button = control('save');
    expect(heading.textContent).toBe('Army growth > 1,000');
    expect(button.getAttribute('aria-describedby')).toBe(heading.id);
    const badge = within(button).getByTestId('download-advisory');
    expect(badge.textContent).toBe(heading.textContent);
    expect(badge.getAttribute('aria-hidden')).toBe('true');
    click('reset');
    expect(screen.queryByTestId('army-growth-indicator')).toBeNull();
    expect(screen.queryByTestId('download-advisory')).toBeNull();
  });

  it('omits goods and transfers that leave the player total unchanged', () => {
    enter('logs', 600);
    enter('privates', 15);
    click('row-4');
    enter('sergeants', 7);
    expect(screen.queryByRole('region', { name: 'Net change in soldiers' })).toBeNull();
    expect(screen.queryByTestId('army-change-0')).toBeNull();
    expect(control('edits-0')).toBeDefined();
    expect(control('edits-4')).toBeDefined();
  });
});
