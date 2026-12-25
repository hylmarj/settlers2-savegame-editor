import { describe, expect, it } from '@jest/globals';
import { SaveGame } from '../../../src/core/SaveGame';
import { goldHeadquartersFixture } from '../../fixtures/goldHeadquarters';
import { inventoryContract } from '../../fixtures/inventoryContract';
import { expectBytes, expectSaveError } from './saveAssertions';

// Inventory slots zero and two point at structures three and zero. Slot one
// is free. The guardhouse uses structure two, the same number as the second HQ slot.
const { structures, inventories } = goldHeadquartersFixture();

describe('Multiple Gold headquarters for one player', () => {
  it.each([
    { target: 'first HQ', ids: [0] },
    { target: 'second HQ', ids: [2] },
    { target: 'both HQs in reverse order', ids: [2, 0] },
  ])('updates $target independently at all 61 inventory offsets', ({ ids }) => {
    const source = goldHeadquartersFixture().bytes;
    const game = SaveGame.open(source);
    expect(game.world.skipped).toBe(0);
    expect(game.world.buildings).toMatchObject([
      { id: 0, buildingId: 3, owner: 0, type: 'hq' },
      { id: 2, buildingId: 0, owner: 0, type: 'hq' },
    ]);
    const expected = source.slice();
    const view = new DataView(expected.buffer);
    const changes = ids.flatMap((id) =>
      inventoryContract.map(([item, offset]) => {
        const value = 513 + id * 256 + offset;
        view.setUint16(inventories + 141 * id + offset, value, true);
        return { id, item, value };
      }),
    );
    const copy = game.export(changes);
    expectBytes(copy, expected);
    expectBytes(source, goldHeadquartersFixture().bytes);
    const reopened = SaveGame.open(copy);
    expect(reopened.world.military).toEqual(game.world.military);
    for (const { id, item, value } of changes) {
      expect(reopened.world.buildings.find((b) => b.id === id)?.stock[item]).toBe(value);
    }
  });

  it('distinguishes HQ slot two from guardhouse structure two in one export', () => {
    const { bytes, guardhouse, garrison, player } = goldHeadquartersFixture();
    const expected = bytes.slice();
    const view = new DataView(expected.buffer);
    view.setUint16(inventories + 30, 42, true);
    view.setUint16(inventories + 2 * 141 + 30, 513, true);
    view.setUint16(inventories + 2 * 141 + 114, 888, true);
    expected[guardhouse + 16] = 2;
    expected.set([2, 0, 0, 0, 0, 2], garrison + 6);
    // DOS warehouse changes retain their historical byte contract. Only
    // the military post contributes to the extra owner balance words.
    view.setUint16(player + 226, 6, true);
    view.setUint16(player + 258, 242, true);
    view.setUint16(player + 304, 38, true);
    view.setUint16(player + 312, 3, true);
    view.setUint16(player + 320, 81, true);
    const copy = SaveGame.open(bytes).export(
      [
        { id: 2, item: 'generals', value: 888 },
        { id: 0, item: 'coins', value: 42 },
        { id: 2, item: 'coins', value: 513 },
      ],
      [{ id: 2, coins: 2, ranks: [0, 0, 0, 0, 2] }],
    );
    expectBytes(copy, expected);
    const { buildings, military } = SaveGame.open(copy).world;
    expect(buildings).toMatchObject([
      { id: 0, stock: { coins: 42, generals: 0 } },
      { id: 2, stock: { coins: 513, generals: 888 } },
    ]);
    expect(military).toMatchObject([{ id: 2, coins: 2, ranks: [0, 0, 0, 0, 2] }]);
  });

  it.each([
    ['two inventories claiming the same structure', inventories + 2 * 141 + 138, 3],
    ['two structures claiming the same inventory', structures + 16, 0],
  ] as const)('rejects the unpaired HQ with %s', (_, offset, link) => {
    const source = goldHeadquartersFixture().bytes;
    new DataView(source.buffer).setUint16(offset, link, true);
    const game = SaveGame.open(source);
    expect(game.world.skipped).toBe(1);
    expect(game.world.buildings).toMatchObject([{ id: 0, buildingId: 3 }]);
    const edit = { id: 0, item: 'privates', value: 1025 } as const;
    for (const id of [1, 2]) {
      expectSaveError(() => game.export([edit, { ...edit, id }]), 'invalidChange');
    }
    const expected = source.slice();
    new DataView(expected.buffer).setUint16(inventories + 106, edit.value, true);
    expectBytes(game.export([edit]), expected);
  });

  it('refuses both HQs when they share one entrance', () => {
    const source = goldHeadquartersFixture().bytes;
    const view = new DataView(source.buffer);
    view.setUint16(structures + 1, view.getUint16(structures + 3 * 28 + 1, true), true);
    expectSaveError(() => SaveGame.open(source), 'empty');
  });
});
