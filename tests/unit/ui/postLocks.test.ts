/** @jest-environment jsdom */
import { describe, expect, it } from '@jest/globals';
import { screen } from '@testing-library/preact';
import { TextDecoder } from 'node:util';
import { demoWorld } from '../../../src/app/Demo';
import { dictionaries, languages } from '../../../src/i18n/locale';
import { en } from '../../../src/i18n/en';
import { postLockMessage } from '../../../src/ui/postLocks';
import { goldMilitaryFixture, goldMilitaryLayout } from '../../fixtures/goldMilitary';
import { armorDelivery } from '../../fixtures/rttrMilitary';
import { choose, click, control } from './fixture';
import { openPosts } from './openPosts';

Object.defineProperty(globalThis, 'TextDecoder', { value: TextDecoder, configurable: true });

describe('Military control restrictions', () => {
  const { structures, garrisons, order } = goldMilitaryLayout;
  const barracks = structures + 4 * 28;
  it.each([
    ['unknown delivery flag', barracks + 8, [255], 'lockPolicy'],
    ['unverified coin request', order + 3, [0], 'lockOrders'],
    ['protected harbor request', order + 8, [0, 0], 'lockDelivery'],
    ['empty post', garrisons + 6, [0, 0], 'lockEmpty'],
    ['unknown occupation flags', barracks + 7, [0], 'locked'],
  ] as const)('explains the Gold restriction caused by %s', async (_, offset, replacement, key) => {
    const { bytes } = goldMilitaryFixture();
    bytes.set(replacement, offset);
    await openPosts('gold', bytes);
    expect(control('post-lock').textContent).toBe(en.posts[key]);
    expect(screen.queryByTestId('post-delivery')).toBeNull();
    click('post-5');
    expect(screen.queryByTestId('post-lock')).toBeNull();
  });

  it('translates the RttR armor restriction while keeping coins editable', async () => {
    await openPosts('rttr', armorDelivery());
    click('post-22');
    for (const language of languages) {
      choose('language', language);
      expect(screen.getByTestId('armor-pending').textContent).toBe(
        dictionaries[language].posts.lockArmor,
      );
      expect(screen.getByTestId('post-rank-0')).toBeDefined();
      expect(screen.queryByTestId('post-armor-delivery')).toBeNull();
      expect(control('post-coins')).toBeDefined();
    }
  });

  const post = demoWorld().military![0]!;
  const p = en.posts;
  it.each([
    ['gold', {}, ''],
    ['gold', { editableCount: false }, p.locked],
    ['rttr', { editableRanks: false, present: 0 }, p.lockEmpty],
    ['rttr', { editableRanks: false, reserved: 0 }, p.locked],
    ['rttr', { editableDelivery: false, incomingCoins: 0 }, p.locked],
    [
      'rttr',
      { editableDelivery: false, editableRanks: false },
      p.lockReserved + ' ' + p.lockDelivery,
    ],
  ] as const)('uses the verified %s permissions for %j', (edition, change, expected) => {
    expect(postLockMessage({ ...post, ...change }, edition, p)).toBe(expected);
  });
});
