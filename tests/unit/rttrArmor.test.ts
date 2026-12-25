import { describe, expect, it } from '@jest/globals';
import { RttrSave } from '../../src/rttr/RttrSave';
import { inspectMilitary as inspect } from '../fixtures/inspectMilitary';
import { verifyTimers } from '../fixtures/verifyMilitaryTimers';
import { alterBarracks, armorDelivery, militaryFixture } from '../fixtures/rttrMilitary';

const variants = ([14, 15] as const).flatMap((version) =>
  [false, true].map((packed) => ({ version, packed })),
);
const privateOnly = [1, 0, 0, 0, 0];

/** Read the independent goods row and all five armored job subset counters.
 * @param save - Decoded candidate.
 * @param owner - Physical player slot.
 * @returns Stored armor followed by the equipped counts in game order.
 */
function inventory({ raw, data }: ReturnType<typeof inspect>, owner: number) {
  return [39, 78, 79, 80, 81, 82].map((row) => raw.readUInt32BE(data.totals.get(owner)! + row * 4));
}

describe('Leather Economy in military buildings', () => {
  it.each(variants)(
    'shares armor deltas with stores in snapshot $version, packed $packed',
    (options) => {
      const { bytes, encode } = militaryFixture(options);
      const game = new RttrSave(bytes);
      const changes = [1, 2, 4, 6].map((armor, i) => ({ id: 21 + i, armor, acceptsArmor: true }));
      const saved = game.export([{ id: 1, item: 'armor', value: 7 }], changes);
      const result = inspect(saved);
      expect(encode(result.raw).equals(saved)).toBe(true);
      expect(inventory(result, 0)).toEqual([210, 15, 15, 15, 15, 15]);
      expect(inventory(result, 1)).toEqual([210, 15, 15, 15, 15, 15]);
      expect(result.data.timers).toMatchObject({ count: 5, next: 14 });
      for (const { id, armor } of changes) {
        const { record, building } = result.data.military.get(id)!;
        expect(building).toMatchObject({
          armor,
          armorCapacity: armor,
          incomingArmor: 0,
          minimumArmor: 0,
          armoredRanks: [0, 0, 0, 0, 0],
          acceptsArmor: true,
          editableArmor: true,
          editableArmorDelivery: true,
          editableRanks: true,
        });
        expect(result.raw[record.end + 6]).toBe(armor);
        expect(result.raw[record.end + 7]).toBe(1);
        expect(result.raw.readUInt32BE(record.end + 8)).toBe(0);
        expect(result.raw.readUInt32BE(record.end + 12 + 16)).toBe(4);
      }
      const empty = inspect(
        new RttrSave(saved).export(
          [],
          changes.map(({ id }) => ({ id, armor: 0 })),
        ),
      );
      expect(inventory(empty, 0)[0]).toBe(207);
      expect(inventory(empty, 1)[0]).toBe(200);
      expect([...empty.data.timers.links.keys()]).toEqual([9, 14, 15, 16, 17]);
    },
  );
  it.each([
    { version: 9 },
    { version: 9, leather: true },
    { version: 14, leather: false },
    { version: 15, leather: false },
  ] as const)('omits armor and rejects injected equipment commands with %j', (options) => {
    const game = new RttrSave(militaryFixture(options).bytes);
    for (const post of game.world.military!) {
      expect(post).not.toHaveProperty('armor');
      expect(post).not.toHaveProperty('acceptsArmor');
      expect(post).not.toHaveProperty('armoredRanks');
    }
    for (const change of [{ armor: 0 }, { acceptsArmor: true }]) {
      expect(() => game.export([], [{ id: 21, ...change, coins: 1 }])).toThrow('invalidChange');
    }
    const result = inspect(game.export([], [{ id: 21, ranks: [2, 0, 0, 0, 0] }]));
    expect(result.data.military.get(21)!.building.present).toBe(2);
    expect(result.data.timers.count).toBe(1);
  });
  it.each([
    ['invalid armor flag', 56, 2, true],
    ['overfilled storage', 75, 2, true],
    ['invalid delivery flag', 76, 2, true],
    ['disabled armor stock', 75, 1, false],
    ['disabled equipped soldier', 56, 1, false],
  ] as const)('protects the entire post with %s', (_reason, offset, value, leather) => {
    const game = new RttrSave(alterBarracks(offset, value, leather));
    expect(game.world.military![0]).toMatchObject({ editableCoins: false, editableRanks: false });
    expect(() => game.export([], [{ id: 21, armor: 1 }])).toThrow('invalidChange');
    expect(() => game.export([], [{ id: 21, acceptsArmor: true }])).toThrow('invalidChange');
  });
  it.each([-1, 0.1, 2, NaN, Infinity, null])(
    'rejects invalid armor balance %s before export',
    (armor) => {
      const game = new RttrSave(militaryFixture().bytes);
      expect(() => game.export([], [{ id: 21, armor: armor as number, coins: 1 }])).toThrow(
        'invalidChange',
      );
    },
  );
  it('rejects a numeric policy even when it would coerce to the current value', () => {
    const game = new RttrSave(militaryFixture().bytes);
    expect(() =>
      game.export([], [{ id: 21, acceptsArmor: 0 as unknown as boolean, coins: 1 }]),
    ).toThrow('invalidChange');
  });
  it('reserves an ordered piece without changing its destination or delivery policy', () => {
    const game = new RttrSave(armorDelivery());
    expect(game.world.military![1]).toMatchObject({
      incomingArmor: 1,
      armorCapacity: 2,
      acceptsArmor: true,
      editableArmor: true,
      editableArmorDelivery: false,
      editableDelivery: true,
    });
    for (const change of [{ armor: 2 }, { acceptsArmor: false }]) {
      expect(() => game.export([], [{ id: 22, ...change }])).toThrow('invalidChange');
    }
    const result = inspect(game.export([], [{ id: 22, armor: 1, acceptsCoins: false }]));
    const { building, record } = result.data.military.get(22)!;
    expect(building).toMatchObject({
      armor: 1,
      incomingArmor: 1,
      acceptsArmor: true,
      acceptsCoins: false,
    });
    expect(result.raw.readUInt32BE(record.armorUpgrade + 23)).toBe(35);
    expect(inventory(result, 0)[0]).toBe(201);
  });
  it('checks owner overflow after combining spare suits from both building types', () => {
    const { raw, encode, bytes } = militaryFixture();
    const { data } = inspect(bytes);
    raw.writeUInt32BE(0xffffffff, data.totals.get(0)! + 39 * 4);
    const stock = data.records.get(1)!.start + 39 * 9;
    raw.writeUInt32BE(1, stock);
    raw.writeUInt32BE(1, stock + 4);
    const game = new RttrSave(encode(raw));
    const posts = [{ id: 21, armor: 1 }];
    expect(() => game.export([], posts)).toThrow('invalidChange');
    const result = inspect(game.export([{ id: 1, item: 'armor', value: 0 }], posts));
    expect(inventory(result, 0)[0]).toBe(0xffffffff);
  });
});

describe('Equipment timers and resident identities', () => {
  it('schedules independent searches and upgrades, preserves deadlines and cancels only empty stock', () => {
    const game = new RttrSave(militaryFixture().bytes);
    const paused = new RttrSave(game.export([], [{ id: 22, acceptsCoins: false }]));
    const supplied = paused.export(
      [],
      [{ id: 22, coins: 1, armor: 1, acceptsCoins: true, acceptsArmor: true }],
    );
    const result = inspect(supplied);
    const { data } = result;
    const { header, promotion, armorOrder, armorUpgrade } = data.military.get(22)!.record;
    verifyTimers(result, 22, [
      [header + 10, 10, 200, 1],
      [promotion, 11, 100, 2],
      [armorOrder, 12, 200, 3],
      [armorUpgrade, 13, 100, 4],
    ]);
    const full = new RttrSave(supplied).export([], [{ id: 22, armor: 2, acceptsArmor: false }]);
    expect(inspect(full).data.timers.next).toBe(14);
    const empty = inspect(new RttrSave(full).export([], [{ id: 22, armor: 0 }]));
    expect([...empty.data.timers.links.keys()]).toEqual([9, 10, 11, 12]);
    expect(empty.raw.readUInt32BE(armorUpgrade)).toBe(0);
    expect(empty.raw.readUInt32BE(armorOrder)).toBe(12);
    expect(empty.raw[armorOrder - 1]).toBe(0);
    expect(empty.data.military.get(22)!.building.coins).toBe(1);
  });
  it.each([
    [4, 1],
    [16, 2],
  ] as const)('rejects a mismatched equipment event field at +%i', (field, value) => {
    const { bytes, encode } = militaryFixture();
    const { raw, data } = inspect(new RttrSave(bytes).export([], [{ id: 21, armor: 1 }]));
    raw.writeUInt32BE(value, data.military.get(21)!.record.armorUpgrade + field);
    expect(() => new RttrSave(encode(raw)).export([], [{ id: 21, armor: 0 }])).toThrow(
      'invalidChange',
    );
  });
  it('retains the equipped private when adding, reassigning and removing other residents', () => {
    const source = alterBarracks(56, 1);
    const game = new RttrSave(source);
    expect(game.world.military![0]).toMatchObject({
      armoredRanks: privateOnly,
      editableRanks: true,
    });
    expect(Object.isFrozen(game.world.military![0]!.armoredRanks)).toBe(true);
    const stock = game.export([], [{ id: 21, armor: 1 }]);
    expect(inspect(stock).data.timers.count).toBe(1);
    const pair = new RttrSave(stock).export([], [{ id: 21, ranks: [2, 0, 0, 0, 0] }]);
    const both = inspect(pair);
    const { record, building } = both.data.military.get(21)!;
    expect(record.residents).toEqual([35, 31]);
    expect(building.armoredRanks).toEqual(privateOnly);
    expect(both.data.timers.count).toBe(2);
    expect(both.raw.readUInt32BE(record.armorUpgrade + 16)).toBe(4);
    const promoted = new RttrSave(pair).export([], [{ id: 21, ranks: [1, 0, 0, 0, 1] }]);
    const changed = inspect(promoted);
    expect(changed.data.military.get(21)!.record.residents).toEqual([31, 35]);
    expect(changed.balance(0)).toEqual([200, 200, 200, 200, 200, 201]);
    expect(inventory(changed, 0)).toEqual([201, 15, 15, 15, 15, 15]);
    const remove = new RttrSave(promoted);
    expect(() => remove.export([], [{ id: 21, ranks: [0, 0, 0, 0, 1] }])).toThrow('invalidChange');
    const result = inspect(remove.export([], [{ id: 21, ranks: privateOnly }]));
    expect(result.data.military.get(21)!.record.residents).toEqual([31]);
    expect(result.data.timers.count).toBe(1);
    expect(result.data.military.get(21)!.building.armor).toBe(1);
    const before = inspect(source);
    const from = before.data.military.get(21)!.record.start + 1;
    const to = result.data.military.get(21)!.record.start + 1;
    expect(result.raw.subarray(to, to + 48)).toEqual(before.raw.subarray(from, from + 48));
  });
  it('orders multiple equipped survivors by ID within a rank while keeping a general protected', () => {
    const { bytes, encode } = militaryFixture();
    const { raw, data } = inspect(
      new RttrSave(bytes).export([], [{ id: 24, ranks: [2, 0, 0, 0, 1] }]),
    );
    const at = data.military.get(24)!.record.start + 1;
    for (const offset of [0, 48, 96]) raw[at + offset + 35] = 1;
    const game = new RttrSave(encode(raw));
    expect(() => game.export([], [{ id: 24, ranks: [3, 0, 0, 0, 0] }])).toThrow('invalidChange');
    const result = inspect(game.export([], [{ id: 24, ranks: [3, 0, 0, 0, 2], armor: 6 }]));
    const { building, record } = result.data.military.get(24)!;
    expect(record.residents).toEqual([37, 34, 35, 38, 36]);
    expect(building.armoredRanks).toEqual([2, 0, 0, 0, 1]);
    expect(inventory(result, 1)).toEqual([206, 15, 15, 15, 15, 15]);
  });
});
