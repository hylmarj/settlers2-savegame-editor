import { describe, expect, it } from '@jest/globals';
import { SaveGame } from '../../../src/core/SaveGame';
import { createSave } from '../../fixtures/createSave';
import {
  expandGoldTable,
  goldMilitaryFixture,
  goldMilitaryImportFixture,
  goldMilitaryLayout,
} from '../../fixtures/goldMilitary';
import { expectBytes, expectSaveError } from './saveAssertions';

const { flags, goods, order, structures, inventories, garrisons } = goldMilitaryLayout;
const barracks = structures + 4 * 28;
const edit = { id: 0, item: 'boards', value: 777 } as const;

/**
 * Mutate one byte while keeping all other independent fixture fields intact.
 * @param offset - Absolute address in the fixture.
 * @param value - One unsigned byte.
 * @returns Parsed DOS world for the altered input.
 */
function changed(offset: number, value: number) {
  const { bytes } = goldMilitaryFixture();
  bytes[offset] = value;
  return SaveGame.open(bytes).world;
}

describe('Gold military buildings', () => {
  it('resolves all four types, keeps rank order and follows current owners across a capture', () => {
    const { military, buildings, militaryStatus } = SaveGame.open(
      goldMilitaryFixture().bytes,
    ).world;
    expect(militaryStatus).toBeUndefined();
    expect(buildings).toHaveLength(1);
    expect(military).toMatchObject([
      {
        id: 4,
        type: 'barracks',
        x: 95,
        y: 79,
        owner: 0,
        capacity: 2,
        coinCapacity: 1,
        present: 1,
        reserved: 1,
        ranks: [1, 0, 0, 0, 0],
        coins: 0,
        incomingCoins: 1,
        acceptsCoins: true,
      },
      {
        id: 1,
        type: 'guardhouse',
        x: 22,
        y: 20,
        owner: 1,
        capacity: 3,
        coinCapacity: 2,
        present: 3,
        reserved: 0,
        ranks: [1, 1, 1, 0, 0],
        coins: 1,
        incomingCoins: 0,
        acceptsCoins: false,
      },
      {
        id: 5,
        type: 'watchtower',
        x: 41,
        y: 39,
        owner: 0,
        capacity: 6,
        coinCapacity: 4,
        present: 4,
        reserved: 0,
        ranks: [0, 1, 0, 2, 1],
        coins: 2,
        incomingCoins: 0,
        acceptsCoins: false,
      },
      {
        id: 2,
        type: 'fortress',
        x: 57,
        y: 44,
        owner: 0,
        capacity: 9,
        coinCapacity: 6,
        present: 7,
        reserved: 1,
        ranks: [1, 2, 1, 1, 2],
        coins: 3,
        incomingCoins: 0,
        acceptsCoins: true,
      },
    ]);
    expect(Object.isFrozen(military)).toBe(true);
    for (const post of military!) {
      expect(Object.isFrozen(post)).toBe(true);
      expect(Object.isFrozen(post.ranks)).toBe(true);
      expect(post).toMatchObject({
        editableCoins: true,
        editableDelivery: true,
        editableRanks: true,
        editableCount: true,
      });
    }
  });

  it.each([
    ['out-of-range structure', garrisons, 6],
    ['nonmilitary structure', barracks, 9],
    ['wrong backlink', barracks + 20, 1],
    ['construction site', barracks + 5, 255],
    ['unknown entrance', barracks + 1, 19],
    ['mismatched flag owner', garrisons + 4, 1],
    ['different capacity', garrisons + 12, 3],
    ['overbooked garrison', garrisons + 5, 2],
    ['contradictory rank counts', garrisons + 7, 2],
    ['storage tile', barracks + 1, 0],
  ] as const)('omits a post with a %s and keeps the remaining posts', (_, at, value) => {
    const world = changed(at, value);
    expect(world.military?.map((b) => b.id)).toEqual([1, 5, 2]);
    expect(world.militaryStatus).toBe('partial');
    expect(world.buildings).toHaveLength(1);
  });

  it('omits all posts sharing a disputed entrance, including a third claimant', () => {
    const { bytes } = goldMilitaryFixture();
    bytes[structures + 2 * 28 + 1] = 1;
    bytes[structures + 5 * 28 + 1] = 1;
    const { military, militaryStatus } = SaveGame.open(bytes).world;
    expect(military?.map((post) => post.id)).toEqual([1]);
    expect(militaryStatus).toBe('partial');
  });

  it('recognizes an empty military table when every slot is free', () => {
    const world = SaveGame.open(createSave()).world;
    expect(world.military).toEqual([]);
    expect(world.militaryStatus).toBeUndefined();
  });

  it.each([
    ['count', 'unverified', []],
    ['all', 'unverified', []],
    ['capacity', 'partial', [1, 5, 2]],
  ] as const)(
    'protects rejected records on a storage export after a %s fault',
    (fault, status, ids) => {
      const bytes = goldMilitaryImportFixture(fault);
      const game = SaveGame.open(bytes);
      expect(game.world.militaryStatus).toBe(status);
      expect(game.world.military?.map((post) => post.id)).toEqual(ids);
      expect(game.world.skipped).toBe(0);
      // Disabling deliveries would cancel a real pending coin order on a
      // valid barracks. A rejected record must never authorize that change.
      expectSaveError(() => game.export([edit], [{ id: 4, acceptsCoins: false }]), 'invalidChange');
      const expected = bytes.slice();
      new DataView(expected.buffer).setUint16(inventories + 2, edit.value, true);
      const copy = game.export([edit]);
      expectBytes(copy, expected);
      expect(SaveGame.open(copy).world.militaryStatus).toBe(status);
    },
  );

  it('permits a verified tower edit when an unrelated barracks failed validation', () => {
    const bytes = goldMilitaryImportFixture('capacity');
    const copy = SaveGame.open(bytes).export([], [{ id: 5, coins: 3 }]);
    const world = SaveGame.open(copy).world;
    expect(world.militaryStatus).toBe('partial');
    expect(world.military?.find((post) => post.id === 5)?.coins).toBe(3);
    expect(copy[garrisons + 12]).toBe(10);
  });

  it.each([
    ['garrisons', garrisons, 4000],
    ['orders', order, 15000],
  ] as const)('bounds work on oversized %s without losing storage', (_, body, max) => {
    expect(SaveGame.open(expandGoldTable(body, max)).world.military).toHaveLength(4);
    const game = SaveGame.open(expandGoldTable(body, max + 1));
    expect(game.world.military).toEqual([]);
    expect(game.world.militaryStatus).toBe('unverified');
    expect(game.world.buildings).toHaveLength(1);
  });

  it.each([
    ['a false zero occupancy', garrisons - 34 + 16, 0],
    ['too few structures', structures - 34 + 16, 4],
  ] as const)('returns no posts for %s', (_, at, value) => {
    expect(changed(at, value)).toMatchObject({ military: [], militaryStatus: 'unverified' });
  });

  it('reads physical stock and counts both waiting and dispatched coin orders', () => {
    const bytes = expandGoldTable(order, 3);
    const shift = 2 * 12;
    new DataView(bytes.buffer).setUint32(order - 34 + 16, 2, true);
    new DataView(bytes.buffer).setUint32(goods - 34 + 16, 1, true);
    bytes[goods] = 15;
    bytes[goods + 5] = 2;
    bytes.set([1, 0, 60, 3, 255, 15, 0, 0, 255, 255, 0, 0], order + 24);
    bytes[barracks + shift + 4] = 2;
    bytes[barracks + shift + 16] = 0x20;
    expect(SaveGame.open(bytes).world.military?.[0]).toMatchObject({ coins: 0, incomingCoins: 2 });
  });

  it.each([
    ['worker order', order + 4, 0],
    ['different good', order + 5, 16],
    ['different order state', order + 3, 2],
    ['waiting order with a shipment', order + 6, 0],
    ['dispatched order without a shipment', order + 3, 3],
    ['different flag', order, 4],
    ['different owner', order + 11, 1],
    ['inconsistent order count', order - 34 + 16, 0],
    ['stale packed quantity', barracks + 16, 0],
    ['stale order count', barracks + 4, 2],
  ] as const)('hides uncertain coin quantities for a %s without losing ranks', (_, at, value) => {
    const post = changed(at, value).military?.[0];
    expect(post).toMatchObject({ coins: null, incomingCoins: null, present: 1 });
  });

  it('does not count a shipment of another good as a coin', () => {
    const { bytes } = goldMilitaryFixture();
    bytes[order + 3] = 3;
    new DataView(bytes.buffer).setUint16(order + 6, 0, true);
    bytes[goods] = 14;
    expect(SaveGame.open(bytes).world.military?.[0]?.incomingCoins).toBeNull();
  });

  it('leaves unfamiliar delivery flags uninterpreted', () => {
    const post = changed(barracks + 8, 0x81).military?.[0];
    expect(post).not.toHaveProperty('inferredDelivery');
    expect(post?.acceptsCoins).toBeNull();
  });

  it('excludes posts on different flags that share the same coordinates', () => {
    const { bytes } = goldMilitaryFixture();
    bytes.fill(0, flags + 3 * 38 + 4, flags + 3 * 38 + 8);
    expect(SaveGame.open(bytes).world.military?.map((post) => post.id)).toEqual([1, 2]);
  });

  it('rejects a coin overbooking atomically while preserving every post on storage export', () => {
    const { bytes } = goldMilitaryFixture();
    const game = SaveGame.open(bytes);
    expectSaveError(() => game.export([edit], [{ id: 4, coins: 1 }]), 'invalidChange');
    const copy = game.export([edit], []);
    const expected = bytes.slice();
    new DataView(expected.buffer).setUint16(inventories + 2, edit.value, true);
    expectBytes(copy, expected);
    expect(SaveGame.open(copy).world.military).toEqual(game.world.military);
    expectBytes(bytes, goldMilitaryFixture().bytes);
  });
});
