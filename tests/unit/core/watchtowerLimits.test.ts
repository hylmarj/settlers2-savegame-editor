import { describe, expect, it } from '@jest/globals';
import { SaveGame } from '../../../src/core/SaveGame';
import { coinLimit, vacancies } from '../../../src/domain/postRules';
import { goldWatchtowerFixture } from '../../fixtures/goldMilitary';
import { expectBytes, expectSaveError } from './saveAssertions';

/**
 * Resolve by structure slot so an accidental reorder of garrisons cannot
 * redirect any of the assertions to another post.
 * @param game - Decoded synthetic four-post Gold file.
 * @returns The verified watchtower, with its physical capacity checked.
 */
function watchtower(game: SaveGame) {
  const posts = game.world.military;
  expect(posts).toHaveLength(4);
  const post = posts!.find((candidate) => candidate.id === 5);
  expect(post).toMatchObject({ type: 'watchtower', capacity: 6, coinCapacity: 4 });
  return post!;
}

describe('Gold watchtower capacity', () => {
  it.each([
    { claimed: true, reserved: 2, incomingCoins: 1, coins: 3, present: 4, ranks: [1, 0, 0, 2, 1] },
    { claimed: false, reserved: 0, incomingCoins: 0, coins: 4, present: 6, ranks: [1, 0, 0, 2, 3] },
  ])(
    'allows $present residents and $coins coins with $reserved claimed places',
    ({ claimed, reserved, incomingCoins, coins, present, ranks }) => {
      const { bytes, expected } = goldWatchtowerFixture(claimed);
      const game = SaveGame.open(bytes);
      const before = watchtower(game);
      expect(before).toMatchObject({ reserved, incomingCoins, waitingCoins: 0, present: 4 });
      expect(vacancies(before)).toBe(present - 4);
      expect(coinLimit(before)).toBe(coins);
      const copy = game.export([], [{ id: 5, ranks, coins, acceptsCoins: false }]);
      expectBytes(copy, expected);
      const after = watchtower(SaveGame.open(copy));
      expect(after).toMatchObject({
        present,
        reserved,
        ranks,
        coins,
        incomingCoins,
        acceptsCoins: false,
      });
      expect(vacancies(after)).toBe(0);
      expect(coinLimit(after)).toBe(coins);
    },
  );

  it.each([
    ['a fifth resident despite two claims', true, { ranks: [0, 0, 0, 0, 5] }],
    ['a fourth coin while one is on the road', true, { coins: 4 }],
    ['a fourth coin after stopping future deliveries', true, { acceptsCoins: false, coins: 4 }],
    ['a seventh resident in a six-place tower', false, { ranks: [0, 0, 0, 0, 7] }],
    ['a fifth coin in a four-slot tower', false, { coins: 5 }],
  ] as const)('rejects the entire batch for %s', (_, claimed, change) => {
    const { bytes } = goldWatchtowerFixture(claimed);
    const game = SaveGame.open(bytes);
    expectSaveError(
      () => game.export([{ id: 0, item: 'boards', value: 100 }], [{ id: 5, ...change }]),
      'invalidChange',
    );
    expectBytes(bytes, goldWatchtowerFixture(claimed).bytes);
  });
});
