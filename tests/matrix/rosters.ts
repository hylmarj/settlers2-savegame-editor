import { strict as assert } from 'node:assert';
import { SaveGame } from '../../src/core/SaveGame';
import { goldMilitaryFixture, goldMilitaryLayout } from '../fixtures/goldMilitary';
import { RttrSave } from '../../src/rttr/RttrSave';
import { inspectMilitary } from '../fixtures/inspectMilitary';
import { militaryFixture } from '../fixtures/rttrMilitary';

/**
 * Enumerate all ways to divide a given number of residents between ranks.
 * No permutations of the same garrison are repeated.
 * @param remaining - Soldiers still to assign to a rank.
 * @param slots - Number of ranks yet to fill, starting at five.
 * @returns A stream of rank vectors in ascending military rank order.
 */
function* distributions(remaining: number, slots = 5): Generator<number[]> {
  if (slots === 1) {
    yield [remaining];
    return;
  }
  for (let n = 0; n <= remaining; n++) {
    for (const rest of distributions(remaining - n, slots - 1)) yield [n, ...rest];
  }
}

/**
 * Test all nonempty rosters under standard rules and cycle the coin states.
 * This is an exhaustive roster test, not a Cartesian product with all timers.
 * The fixture starts with one private per post, 17 objects, one unrelated
 * event and 200 units per player counter. Check the physical offsets too.
 * @param version - Independent fixture generation for one game format.
 * @returns Number of edited and subsequently restored garrisons.
 */
export function verifyVersion(version: 9 | 14 | 15): number {
  const game = new RttrSave(militaryFixture({ version, packed: false }).bytes);
  let tested = 0;
  for (const [id, capacity, coinCapacity, owner] of [
    [21, 2, 1, 0],
    [22, 3, 2, 0],
    [23, 6, 4, 1],
    [24, 9, 6, 1],
  ] as const) {
    for (let size = 1; size <= capacity; size++) {
      for (const ranks of distributions(size)) {
        const coins = (tested % coinCapacity) + 1;
        const acceptsCoins = tested % 2 === 0;
        const result = game.export([], [{ id, ranks, coins, acceptsCoins }]);
        const { data, raw, balance } = inspectMilitary(result);
        const { building, record } = data.military.get(id)!;
        assert.deepEqual(building.ranks, ranks);
        assert.equal(building.present, size);
        assert.equal(new Set(record.residents).size, size);
        assert.equal(building.coins, coins);
        assert.equal(building.acceptsCoins, acceptsCoins);
        assert.equal(raw.readUInt32BE(8), 16 + size);
        assert.deepEqual(balance(owner), [
          200 + coins,
          ...ranks.map((n, i) => 200 + n - Number(i === 0)),
        ]);
        assert.deepEqual(balance(1 - owner), Array(6).fill(200));
        const restored = new RttrSave(result).export(
          [],
          [{ id, ranks: [1, 0, 0, 0, 0], coins: 0, acceptsCoins: false }],
        );
        const back = inspectMilitary(restored);
        assert.equal(back.data.objects, 17);
        assert.equal(back.data.timers.count, 1);
        assert.deepEqual(back.data.military.get(id)!.building.ranks, [1, 0, 0, 0, 0]);
        assert.deepEqual(back.balance(owner), Array(6).fill(200));
        tested++;
      }
    }
  }
  // The sum of C(capacity + 5, 5) minus one empty state per building.
  assert.equal(tested, 20 + 55 + 461 + 2001);
  return tested;
}

/**
 * Start with one private and no pending orders, allowing every legal number
 * of residents. Use the fixture offsets for the expected file independently
 * of the indexes used by the editor.
 * @returns A detached DOS transport file for the four building sizes.
 */
function freePosts(): Uint8Array {
  const { bytes } = goldMilitaryFixture();
  const { structures, garrisons, order } = goldMilitaryLayout;
  bytes.fill(0, order - 18, order - 10);
  bytes.fill(255, order, order + 12);
  for (const [id, slot] of goldPosts) {
    const post = structures + 28 * id;
    bytes[post + 4] = 0;
    bytes[post + 8] = 5;
    bytes[post + 16] = 0;
    bytes.set([0, 1, 1, 0, 0, 0, 0], garrisons + 13 * slot + 5);
  }
  return bytes;
}

// Structure, physical garrison slot, current owner, soldier limit, coin limit.
const goldPosts = [
  [4, 0, 0, 2, 1],
  [1, 2, 1, 3, 2],
  [5, 3, 0, 6, 4],
  [2, 4, 0, 9, 6],
] as const;

/**
 * Check every nonempty Gold roster, including allocation to a captured
 * fortress. Predict the complete file, then restore it from an independent
 * parse. Delivery and stock states rotate through the roster cases.
 * @returns Count of verified forward and reverse pairs.
 */
export function verifyGold(): number {
  const source = freePosts();
  const game = SaveGame.open(source);
  const { structures, garrisons } = goldMilitaryLayout;
  let tested = 0;
  for (const [id, slot, owner, capacity, coinCapacity] of goldPosts) {
    const player = source.length - 82578 + 10053 * owner;
    for (let size = 1; size <= capacity; size++) {
      for (const ranks of distributions(size)) {
        const coins = tested % (coinCapacity + 1);
        const acceptsCoins = tested % 2 === 0;
        const expected = source.slice();
        const words = new DataView(expected.buffer);
        expected.set([size, ...ranks], garrisons + 13 * slot + 6);
        expected[structures + 28 * id + 16] = coins;
        expected[structures + 28 * id + 8] = acceptsCoins ? 1 : 5;
        words.setUint16(player + 226, 10 + owner + coins, true);
        words.setUint16(player + 258, 100 + owner + coins, true);
        ranks.forEach((value, i) =>
          words.setUint16(player + 304 + 2 * i, 12 + owner + i + value - Number(i === 0), true),
        );
        words.setUint16(player + 320, 200 + owner + size - 1, true);
        const result = game.export([], [{ id, ranks, coins, acceptsCoins }]);
        assert.deepEqual(result, expected);
        const restored = SaveGame.open(result).export(
          [],
          [{ id, ranks: [1, 0, 0, 0, 0], coins: 0, acceptsCoins: false }],
        );
        assert.deepEqual(restored, source);
        tested++;
      }
    }
  }
  assert.equal(tested, 20 + 55 + 461 + 2001);
  return tested;
}
