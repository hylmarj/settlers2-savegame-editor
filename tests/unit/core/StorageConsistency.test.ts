import { describe, expect, it } from '@jest/globals';
import { SaveGame } from '../../../src/core/SaveGame';
import { fixtureLayout } from '../../fixtures/createSave';
import { altered, expectBytes, expectSaveError, slot } from './saveAssertions';

const occupiedStructures = fixtureLayout.structures - 34 + 16;
// Flag record starts indexed by the inventory they serve. Two free flag slots
// occupy only their markers. The flag at 18 belongs to the second warehouse.
const flagOf = {
  0: 18 + 3 * 38 + 2 * 2,
  1: 18 + 38,
  3: 18 + 2 * 38 + 2,
  4: 18,
  5: 18 + 4 * 38 + 2 * 2,
} as const;

/**
 * Move the entrances of the selected inventories onto the map origin. Their
 * buildings will all wrap around to the bottom right corner of the map.
 * @param ids - Storage slots whose distinct flag records should coincide.
 * @returns A fresh fixture with those flags at the origin.
 */
function atOrigin(...ids: (keyof typeof flagOf)[]): Uint8Array {
  return altered(...ids.map((id) => [flagOf[id] + 4, 0, 4] as const));
}

describe('Storage consistency in damaged saves', () => {
  it.each([0, 4])('rejects five verified buildings when the header declares %i', (used) => {
    expectSaveError(() => SaveGame.open(altered([occupiedStructures, used, 4])), 'inconsistent');
  });

  it('accepts a structure count that exceeds the number of verified inventories', () => {
    const game = SaveGame.open(altered([occupiedStructures, 6, 4]));
    expect(game.world.buildings).toHaveLength(5);
    expect(game.world.skipped).toBe(0);
  });

  it('ignores broken references when checking the number of verified links', () => {
    const game = SaveGame.open(altered([occupiedStructures, 4, 4], [slot(4, 138), 6]));
    expect(game.world.buildings.map((b) => b.id)).toEqual([0, 1, 3, 5]);
    expect(game.world.skipped).toBe(1);
  });

  it.each([4, 5])(
    'keeps a valid inventory beside an all-sentinel record when %i structures are declared',
    (used) => {
      const bytes = altered([occupiedStructures, used, 4], [flagOf[1] + 4, 32]);
      // Preserve the reverse link, workers and control bytes of the unusable record.
      bytes.fill(0xff, slot(1), slot(1, 62));
      bytes.fill(0xff, slot(1, 106), slot(1, 116));
      const game = SaveGame.open(bytes);
      expect(game.world.buildings.map((b) => b.id)).toEqual([0, 3, 4, 5]);
      expect(game.world.skipped).toBe(1);
      const edit = { id: 3, item: 'logs', value: 101 } as const;
      expectSaveError(() => game.export([edit, { ...edit, id: 1 }]), 'invalidChange');
      const expected = bytes.slice();
      new DataView(expected.buffer).setUint16(slot(3), edit.value, true);
      expectBytes(game.export([edit]), expected);
    },
  );

  it('detects an impossible structure count even when a collision hides two buildings', () => {
    const bytes = altered([occupiedStructures, 4, 4], [flagOf[1] + 4, 32]);
    expectSaveError(() => SaveGame.open(bytes), 'inconsistent');
  });

  it.each([
    {
      scenario: 'distinct flag IDs belonging to different players on (32, 26)',
      bytes: altered([flagOf[1] + 4, 32]),
      blocked: [1, 3],
      remaining: [0, 4, 5],
    },
    {
      scenario: 'two buildings belonging to the same player at a wrapped tile',
      bytes: atOrigin(0, 3),
      blocked: [0, 3],
      remaining: [1, 4, 5],
    },
    {
      scenario: 'three distinct flags at a single entrance',
      bytes: atOrigin(0, 1, 3),
      blocked: [0, 1, 3],
      remaining: [4, 5],
    },
    {
      scenario: 'two disjoint collisions on different tiles',
      bytes: altered([flagOf[1] + 4, 32], [flagOf[4] + 4, 14], [flagOf[4] + 6, 31]),
      blocked: [0, 1, 3, 4],
      remaining: [5],
    },
  ])('excludes all conflicting records for $scenario', ({ bytes, blocked, remaining }) => {
    const game = SaveGame.open(bytes);
    expect(game.world.buildings.map((b) => b.id)).toEqual(remaining);
    expect(game.world.skipped).toBe(blocked.length);
    const safeEdit = { id: 5, item: 'logs', value: 55 } as const;
    for (const id of blocked) {
      expectSaveError(() => game.export([safeEdit, { ...safeEdit, id }]), 'invalidChange');
    }
    const expected = bytes.slice();
    new DataView(expected.buffer).setUint16(slot(5), 55, true);
    expectBytes(game.export([safeEdit]), expected);
  });

  it('reports an empty save when every occupied inventory shares one tile', () => {
    expectSaveError(() => SaveGame.open(atOrigin(0, 1, 3, 4, 5)), 'empty');
  });

  it('keeps neighboring entrances distinct across the horizontal map seam', () => {
    const bytes = altered([flagOf[1] + 4, 0], [flagOf[3] + 4, 1]);
    const game = SaveGame.open(bytes);
    expect(game.world.skipped).toBe(0);
    expect(game.world.buildings.slice(1, 3)).toMatchObject([
      { id: 1, x: 95, y: 25 },
      { id: 3, x: 0, y: 25 },
    ]);
  });
});
