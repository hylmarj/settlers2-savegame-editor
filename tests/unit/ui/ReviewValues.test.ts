/** @jest-environment jsdom */
import { expect, it } from '@jest/globals';
import { within } from '@testing-library/preact';
import { choose, click, control, enter, openFixture } from './fixture';

/**
 * Match the complete before and after text for one row of the review.
 * @param item - Label of the sole changed good in this test.
 * @param after - Formatted new value or validation message in the active locale.
 * @returns Nothing. A missing row or an incorrect count fails the test.
 */
function expectBoardsChange(item: string, after: string): void {
  const button = within(control('changes')).getByText(item).closest('button');
  expect(button?.querySelector('b')?.textContent).toBe('22 → ' + after);
}

it.each([
  { locale: 'en', item: 'Boards', current: '12,345', invalid: 'Fix' },
  { locale: 'cs', item: 'Prkna', current: '12\u00a0345', invalid: 'Opravit' },
] as const)(
  'shows both the imported and proposed counts in the $locale review',
  async ({ locale, item, current, invalid }) => {
    await openFixture();
    choose('language', locale);
    enter('boards', 12345);
    expectBoardsChange(item, current);
    enter('boards', '');
    expectBoardsChange(item, invalid);
    click('undo');
    expectBoardsChange(item, current);
  },
);
