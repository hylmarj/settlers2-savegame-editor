import { expect, it } from '@jest/globals';
import { SaveGame } from '../../../src/core/SaveGame';
import { encodeFixture } from '../../fixtures/encodeFixture';

/**
 * Create a road between two active flags. Each individual road fits the
 * 96 by 80 fixture, so only the cumulative point limit can exclude it.
 * @param steps - Number of intermediate points, excluding both flags.
 * @returns One road record in the independent fixture encoder's format.
 */
function road(steps: number) {
  const points = Array.from({ length: steps }, (_, i) => [i % 96, Math.floor(i / 96)] as const);
  return [0, 1, points] as const;
}

it('bounds all drawn paths together and preserves the following inventory', () => {
  // 511 paths leave 128 of the documented 65,536 points available.
  const prefix = Array.from({ length: 511 }, () => road(128));
  const game = SaveGame.open(
    encodeFixture({
      flags: [
        [1, 1, 0],
        [3, 5, 0],
      ],
      roads: [...prefix, road(129), road(128), road(1), road(0)],
      storage: [[0, 0, 24, 0, 0, 12, 22, 34, 22, 0]],
      structureCount: 1,
      inventoryCount: 1,
    }),
  );
  const { roads, buildings } = game.world;
  expect(roads).toHaveLength(513);
  expect(roads.slice(511).map((path) => path.points.length - 2)).toEqual([128, 0]);
  expect(roads.reduce((sum, path) => sum + path.points.length - 2, 0)).toBe(65536);
  expect(buildings[0]?.stock.boards).toBe(22);
});
