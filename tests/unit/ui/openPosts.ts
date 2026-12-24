import { screen } from '@testing-library/preact';
import { goldMilitaryFixture } from '../../fixtures/goldMilitary';
import { militaryFixture } from '../../fixtures/rttrMilitary';
import { mount, pick, click } from './fixture';

/**
 * Open a complete synthetic position with the normal file picker, then
 * switch from storage to the military view. Only disk I/O is simulated.
 * @param edition - Selects the synthetic filename and default save.
 * @param bytes - Optional fixture with a particular import or garrison state.
 * @returns The mock recording verified downloads from this document.
 */
export async function openPosts(edition: 'gold' | 'rttr', bytes?: Uint8Array) {
  const { read, download } = mount();
  const gold = edition === 'gold';
  read.mockResolvedValueOnce(
    bytes ?? (gold ? goldMilitaryFixture().bytes : militaryFixture().bytes),
  );
  pick('file', gold ? 'TRANS900.DAT' : 'Garrison.sav');
  await screen.findByTestId('mode-military');
  click('mode-military');
  return download;
}
