/** @jest-environment jsdom */
import { describe, expect, it } from '@jest/globals';
import { screen } from '@testing-library/preact';
import { reserveFixture } from '../../fixtures/goldHeadquarters';
import { goldWatchtowerFixture } from '../../fixtures/goldMilitary';
import { mount, pick, enter, choose, click, control, batch } from './fixture';

/**
 * Load an isolated Gold position through the same file picker as other UI tests.
 * @param bytes - Synthetic transport file with the required reservations.
 * @returns A promise that resolves when the first HQ is ready to edit.
 */
async function open(bytes: Uint8Array) {
  mount().read.mockResolvedValueOnce(bytes);
  pick('file', 'TRANS900.DAT');
  await screen.findByTestId('item-privates');
}

describe('Gold free stock and reservations', () => {
  it('separates available soldiers from defenders in a batch and its undo', async () => {
    await open(reserveFixture().bytes);
    expect(control('reserve-generals').textContent).toBe('Reserve 0 / 1');
    enter('generals', '');
    expect(control('reserve-generals').textContent).toBe('Reserve 0 / 1');
    click('undo');
    batch('army', 'set', 100);
    expect(control('army-total').textContent).toContain('20 → 500');
    expect(control('army-change-0').textContent).toBe('+484');
    expect(control('reserve-privates').textContent).toBe('Reserve 1 / 1');
    expect(control('reserve-generals').textContent).toBe('Reserve 0 → 1 / 1');
    expect(screen.getAllByText('HQ reserve +1')).toHaveLength(4);
    choose('building', '2');
    enter('corporals', 200);
    expect(control('army-change-0').textContent).toBe('+686');
    choose('language', 'cs');
    expect(control('reserve-corporals').textContent).toBe('Záloha 1 → 3 / 3');
    expect(control('changes').textContent).toContain('Obranná záloha +2');
    click('reset');
    expect(control('army-change-0').textContent).toBe('+484');
    click('undo');
    expect(control('army-change-0').textContent).toBe('+686');
  });

  it('explains both watchtower limits even when the incoming coin cannot be recalled', async () => {
    await open(goldWatchtowerFixture(true).bytes);
    click('mode-military');
    click('post-5');
    choose('language', 'cs');
    expect(control('post-troop-limit').textContent).toContain('4 / 6');
    click('post-delivery');
    expect(control('post-coin-limit').textContent).toContain('3 / 4');
    expect(control('post-coins').getAttribute('aria-describedby')).toBe('post-coin-limit');
  });
});
