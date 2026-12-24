import { inspectMilitary as inspect } from '../fixtures/inspectMilitary';
import { Container } from '../../src/rttr/Container';
import { describe, expect, it, jest } from '@jest/globals';
import type { MilitaryChange } from '../../src/model/MilitaryChange';
import { MilitaryEvents } from '../../src/rttr/MilitaryEvents';
import { RttrSave } from '../../src/rttr/RttrSave';
import { SnapshotEdits } from '../../src/rttr/SnapshotEdits';
import { militaryFixture } from '../fixtures/rttrMilitary';

const variants = ([9, 14, 15] as const).flatMap((version) =>
  [false, true].map((packed) => ({ version, packed })),
);
const original = [1, 0, 0, 0, 0];
const general = [0, 0, 0, 0, 1];

/** Modify one garrison's wire values before the reader has seen it.
 * @param offset - Byte offset relative to the barracks' military header.
 * @param value - Independent replacement byte.
 * @returns A complete uncompressed save with the mutation.
 */
function altered(offset: number, value: number) {
  const { raw, offsets, encode } = militaryFixture();
  raw[offsets[0]! + offset] = value;
  return encode(raw);
}

/** Insert a single definition in a typed list or defender field and advance
 * the two unrelated counters tracked by the game. Use ID 35 in every case.
 * @param version - Snapshot generation.
 * @param kind - Concrete type of the inserted definition.
 * @param task - State of an active defender if applicable.
 * @returns A SAV with the new reference at a specific position in the first post.
 */
function assignment(version: 9 | 15, kind: 11 | 12 | 57, task = 0) {
  const { raw, offsets, encode } = militaryFixture({ version });
  const header = offsets[0]!;
  const size = version === 9 ? 47 : 48;
  const soldier = raw.subarray(header + 21, header + 21 + size);
  const at = header + (kind === 11 ? -4 : kind === 12 ? 18 : 19);
  const entry =
    kind === 57
      ? Buffer.from('000000230603000000151c00000015000000000000', 'hex')
      : kind === 12
        ? Buffer.from(soldier)
        : Buffer.concat([
            soldier.subarray(0, size - 6),
            Buffer.of(task),
            Buffer.alloc(task ? 14 : 10),
          ]);
  entry.writeUInt32BE(35);
  entry.writeUInt16BE(65535 ^ kind ^ 35, entry.length - 2);
  raw.writeUInt32BE(raw.readUInt32BE(8) + 1, 8);
  raw.writeUInt32BE(35, 26);
  return encode(
    Buffer.concat([
      raw.subarray(0, at),
      kind === 11 ? Buffer.alloc(0) : Buffer.of(1),
      entry,
      raw.subarray(at + (kind === 11 ? 4 : 1)),
    ]),
  );
}

describe('Return to the Roots military registers', () => {
  it.each(variants)('reads four post types in v$version with compression $packed', (options) => {
    const { bytes } = militaryFixture(options);
    const game = new RttrSave(bytes);
    expect(game.world.buildings).toHaveLength(6);
    expect(
      game.world.military!.map((b) => [
        b.id,
        b.owner,
        b.type,
        b.capacity,
        b.coinCapacity,
        b.x,
        b.y,
      ]),
    ).toEqual([
      [21, 0, 'barracks', 2, 1, 3, 1],
      [22, 0, 'guardhouse', 3, 2, 4, 1],
      [23, 1, 'watchtower', 6, 4, 5, 1],
      [24, 1, 'fortress', 9, 6, 6, 1],
    ]);
    for (const post of game.world.military!) {
      expect(post).toMatchObject({
        ranks: original,
        reserved: 0,
        present: 1,
        coins: 0,
        acceptsCoins: true,
        editableCoins: true,
        editableRanks: true,
        editableDelivery: true,
        editableCount: true,
      });
      expect(Object.isFrozen(post.ranks)).toBe(true);
    }
  });
  it.each([
    [9, 0, 0],
    [9, 4, 1],
    [9, 17, 1],
    [15, 0, 1],
  ] as const)(
    'counts the v%i flag defender in state %i as %i reserved place(s)',
    (version, task, reserved) => {
      expect(new RttrSave(assignment(version, 11, task)).world.military![0]).toMatchObject({
        reserved,
        defenders: reserved,
        editableRanks: false,
      });
    },
  );
  it('reserves a place for an incoming reinforcement without counting it as a resident', () => {
    const game = new RttrSave(assignment(15, 12));
    expect(game.world.military![0]).toMatchObject({
      reserved: 1,
      incoming: 1,
      present: 1,
      ranks: original,
      editableCount: false,
    });
    expect(() => game.export([], [{ id: 21, ranks: general }])).toThrow('invalidChange');
  });
  it('protects the destination of a coin in transit and reserves its space', () => {
    const game = new RttrSave(assignment(15, 57));
    expect(game.world.military![0]).toMatchObject({ incomingCoins: 1, editableDelivery: false });
    expect(() => game.export([], [{ id: 21, coins: 1 }])).toThrow('invalidChange');
    expect(() => game.export([], [{ id: 21, acceptsCoins: false }])).toThrow('invalidChange');
  });
  it('protects a soldier referenced from a second object', () => {
    const { raw, offsets, encode } = militaryFixture();
    const at = offsets[1]! + 18;
    const game = new RttrSave(
      encode(Buffer.concat([raw.subarray(0, at), Buffer.of(1, 0, 0, 0, 31), raw.subarray(at + 1)])),
    );
    expect(game.world.military!.slice(0, 2).map((b) => b.editableRanks)).toEqual([false, false]);
  });
  it.each([
    ['new construction', 0, 1],
    ['capture', 5, 1],
    ['wrong size', 4, 3],
    ['invalid policy', 2, 2],
    ['excess stock', 1, 2],
    ['foreign owner', 47, 1],
    ['wrong position', 27, 7],
    ['wrong row', 29, 3],
    ['wrong home building', 61, 1],
    ['missing home building', 61, 0],
    ['wrong node class', 25, 8],
  ] as const)('locks all controls during %s', (_reason, offset, value) => {
    const game = new RttrSave(altered(offset, value));
    expect(game.world.military![0]).toMatchObject({
      editableCoins: false,
      editableRanks: false,
      editableDelivery: false,
      editableCount: false,
    });
    for (const change of [{ coins: 1 }, { acceptsCoins: false }, { ranks: general }]) {
      expect(() => game.export([], [{ id: 21, ...change }])).toThrow('invalidChange');
    }
  });
  it.each([
    ['injury', 62, 2],
    ['armor', 56, 1],
    ['pending departure', 36, 1],
    ['armor stock', 75, 1],
    ['restricted privates', 70, 0],
  ] as const)('keeps soldiers with %s visible but protected', (_reason, offset, value) => {
    const game = new RttrSave(altered(offset, value));
    expect(game.world.military![0]).toMatchObject({
      ranks: original,
      editableRanks: false,
      editableCount: false,
      editableCoins: true,
    });
    const result = new RttrSave(game.export([], [{ id: 21, coins: 1 }]));
    expect(result.world.military![0]).toMatchObject({ coins: 1, editableRanks: false });
  });
  it.each([
    ['healing', 63, 0, true],
    ['foreign owner with a healing event', 63, 1, false],
    ['foreign owner after an inline movement timer', 32, 1, false],
  ] as const)('checks the actual player for %s', (_reason, field, owner, eligible) => {
    const { raw, offsets, encode, bytes } = militaryFixture();
    const { countAt, nextAt } = inspect(bytes).data.timers;
    const header = offsets[0]!;
    const at = header + field;
    raw[header + 47] = owner;
    raw[header + 62] = 2;
    raw.writeUInt32BE(2, countAt);
    raw.writeUInt32BE(11, nextAt);
    const timer = Buffer.from('0000000a0000001f000000c8000001f400000000fff5', 'hex');
    const changed = Buffer.concat([
      raw.subarray(0, at),
      timer,
      raw.subarray(at + 4, nextAt),
      Buffer.of(0, 0, 0, 10),
      raw.subarray(nextAt),
    ]);
    const game = new RttrSave(encode(changed));
    expect(game.world.military![0]).toMatchObject({
      editableCoins: eligible,
      editableDelivery: eligible,
      editableRanks: false,
    });
    const changes = [{ id: 21, coins: 1 }];
    if (eligible) expect(inspect(game.export([], changes)).raw.includes(timer)).toBe(true);
    else expect(() => game.export([], changes)).toThrow('invalidChange');
  });
  it('applies the rank ceiling from lobby settings before constructing the roster', () => {
    const { bytes } = militaryFixture();
    const at = bytes.indexOf(Buffer.from('010000000000000101000001', 'hex'));
    expect(at).toBeGreaterThan(0);
    bytes.writeUInt32BE(0x00900000, at);
    bytes.writeUInt32BE(4, at + 4);
    const game = new RttrSave(bytes);
    expect(game.world.military![0]!.rankLimits).toEqual([2, 0, 0, 0, 0]);
    expect(() => game.export([], [{ id: 21, ranks: general }])).toThrow('invalidChange');
    expect(inspect(game.export([], [{ id: 21, coins: 1 }])).data.timers.count).toBe(1);
  });
  it.each([
    [46, 20],
    [46, 26],
    [-53, 9],
    [-49, 1],
  ])(
    'rejects a damaged owner, position or profession at byte %i with value %i',
    (offset, value) => {
      expect(() => new RttrSave(altered(offset!, value!))).toThrow('inconsistent');
    },
  );
});

describe('Military export transactions', () => {
  it.each(variants)(
    'shares stock and job deltas, timers and troop IDs in v$version with compression $packed',
    (options) => {
      const { bytes, raw: source, encode } = militaryFixture(options);
      const game = new RttrSave(bytes);
      const stocks = [
        { id: 1, item: 'privates', value: 16 },
        { id: 1, item: 'coins', value: 25 },
      ] as const;
      const edits = [
        { id: 21, coins: 1, ranks: [1, 0, 0, 0, 1] },
        { id: 22, ranks: general, coins: 2 },
        { id: 24, ranks: [1, 2, 2, 2, 2], coins: 6, acceptsCoins: false },
      ];
      const output = game.export(stocks, edits);
      const { raw, data, balance } = inspect(output);
      expect(Buffer.from(output).equals(encode(raw))).toBe(true);
      expect(
        Buffer.from(output).equals(game.export([...stocks].reverse(), [...edits].reverse())),
      ).toBe(true);
      expect(data.world.buildings[0]!.stock).toMatchObject({ privates: 16, coins: 25 });
      expect(balance(0)).toEqual([228, 205, 200, 200, 200, 202]);
      expect(balance(1)).toEqual([206, 200, 202, 202, 202, 202]);
      expect(data.objects - source.readUInt32BE(8)).toBe(9);
      expect(raw.readUInt32BE(26)).toBe(43);
      expect(data.timers).toMatchObject({ count: 3, next: 12 });
      expect([...data.timers.links.keys()]).toEqual([9, 10, 11]);
      // The full general-only guardhouse consumes no timer slot.
      expect(raw.readUInt32BE(data.military.get(22)!.record.promotion)).toBe(0);
      const { record, building } = data.military.get(24)!;
      expect(building).toMatchObject({
        present: 9,
        ranks: [1, 2, 2, 2, 2],
        coins: 6,
        acceptsCoins: false,
        editableRanks: true,
      });
      const size = options.version === 9 ? 47 : 48;
      expect(record.residents).toEqual([34, 36, 37, 38, 39, 40, 41, 42, 43]);
      for (const [i, id] of record.residents.entries()) {
        const at = record.start + 1 + i * size;
        const rank = Math.ceil(i / 2);
        expect(raw.readUInt32BE(at)).toBe(id);
        expect(raw[at + 25]).toBe(21 + rank);
        expect(raw[at + size - 7]).toBe(3 + rank);
        expect(raw.readUInt32BE(at + size - 11)).toBe(24);
        expect(raw.readUInt16BE(at + size - 2)).toBe(65535 ^ 12 ^ id);
      }
      const restored = inspect(
        new RttrSave(output).export([], [{ id: 24, ranks: original, coins: 0 }]),
      );
      expect(restored.data.objects).toBe(data.objects - 8);
      expect(restored.raw.readUInt32BE(26)).toBe(43);
      expect(restored.balance(1)).toEqual([200, 200, 200, 200, 200, 200]);
      expect(restored.data.timers).toMatchObject({ count: 2, next: 12 });
      expect(restored.data.military.get(24)!.record.residents).toEqual([34]);
      expect(game.world.military![0]!.coins).toBe(0);
    },
  );
  it('changes only the disable byte when pausing empty barracks', () => {
    const { bytes, raw, offsets, encode } = militaryFixture({ packed: true });
    const result = new RttrSave(bytes).export([], [{ id: 21, acceptsCoins: false }]);
    raw[offsets[0]! + 2] = 1;
    expect(Buffer.from(result).equals(encode(raw))).toBe(true);
  });
  it('arms one search and one promotion, then cancels only the spent balance', () => {
    const { bytes } = militaryFixture();
    const disabled = new RttrSave(bytes).export([], [{ id: 22, acceptsCoins: false }]);
    const both = new RttrSave(disabled).export([], [{ id: 22, acceptsCoins: true, coins: 1 }]);
    const { data, raw } = inspect(both);
    const { header, promotion } = data.military.get(22)!.record;
    for (const [at, id, delay, kind] of [
      [header + 10, 10, 200, 1],
      [promotion, 11, 100, 2],
    ] as const) {
      expect([0, 4, 8, 12, 16].map((diff) => raw.readUInt32BE(at + diff))).toEqual([
        id,
        22,
        200,
        delay,
        kind,
      ]);
      expect(raw.readUInt16BE(at + 20)).toBe(65535 ^ id);
      expect(raw.readUInt32BE(data.timers.links.get(id)!)).toBe(id);
    }
    const more = new RttrSave(both).export([], [{ id: 22, coins: 2 }]);
    expect(inspect(more).data.timers.next).toBe(12);
    const none = inspect(new RttrSave(more).export([], [{ id: 22, coins: 0 }]));
    expect([...none.data.timers.links.keys()]).toEqual([9, 10]);
    expect(none.raw.readUInt32BE(promotion)).toBe(0);
    expect(none.data.timers.next).toBe(12);
  });
  it('balances a removed promotion against a fresh search without reusing its ID', () => {
    const promoted = new RttrSave(militaryFixture().bytes).export([], [{ id: 21, coins: 1 }]);
    const result = inspect(new RttrSave(promoted).export([], [{ id: 21, coins: 0 }]));
    expect([...result.data.timers.links.keys()]).toEqual([9, 11]);
    expect(result.data.timers.next).toBe(12);
  });
  it('preserves queue entries which own a full inline definition', () => {
    const { raw, bytes, encode } = militaryFixture();
    const { countAt, nextAt } = inspect(bytes).data.timers;
    raw.writeUInt32BE(2, countAt);
    const timer = Buffer.from('0000000800000016000000c8000000c800000001fff7', 'hex');
    const changed = Buffer.concat([raw.subarray(0, nextAt), timer, raw.subarray(nextAt)]);
    const result = inspect(new RttrSave(encode(changed)).export([], [{ id: 21, coins: 1 }]));
    expect(result.data.timers.count).toBe(3);
    expect(result.data.timers.links.has(8)).toBe(false);
    expect(result.raw.includes(timer)).toBe(true);
  });
  it('aggregates an owner transfer even when the untouched total is at its limit', () => {
    const { bytes, raw, encode } = militaryFixture();
    const at = inspect(bytes).data.totals.get(0)! + 61 * 4;
    raw.writeUInt32BE(0xffffffff, at);
    const game = new RttrSave(encode(raw));
    const stock = [{ id: 1, item: 'privates', value: 11 }] as const;
    expect(() => game.export(stock)).toThrow('invalidChange');
    expect(inspect(game.export(stock, [{ id: 21, ranks: general }])).balance(0)[1]).toBe(
      0xffffffff,
    );
  });
  const invalid: [string, MilitaryChange[]][] = [
    ['unknown building', [{ id: 20, coins: 1 }]],
    [
      'duplicate command',
      [
        { id: 21, coins: 1 },
        { id: 21, ranks: general },
      ],
    ],
    ['no change', [{ id: 21, ranks: original }]],
    ['coin overflow', [{ id: 21, coins: 2 }]],
    ['negative coins', [{ id: 21, coins: -1 }]],
    ['nonintegral balance', [{ id: 21, coins: 0.5 }]],
    ['invalid delivery', [{ id: 21, acceptsCoins: 1 as unknown as boolean }]],
    ['short roster', [{ id: 21, ranks: [1] }]],
    ['empty post', [{ id: 21, ranks: [0, 0, 0, 0, 0] }]],
    ['fractional rank', [{ id: 21, ranks: [1, 0, 0.5, 0, 0] }]],
    ['negative soldier', [{ id: 21, ranks: [1, 1, -1, 0, 0] }]],
    ['sparse vector', [{ id: 21, ranks: new Array<number>(5) }]],
    ['rank limit', [{ id: 21, ranks: [0, 0, 3, 0, 0] }]],
    ['total capacity', [{ id: 21, ranks: [1, 1, 1, 0, 0] }]],
  ];
  it.each(invalid)(
    'refuses a transaction with %s and leaves the next export intact',
    (_, changes) => {
      const { bytes } = militaryFixture();
      const game = new RttrSave(bytes);
      const valid = [{ id: 22, coins: 1 }];
      const expected = game.export([], valid);
      expect(() => game.export([], changes)).toThrow('invalidChange');
      expect(Buffer.from(game.export([], valid)).equals(expected)).toBe(true);
    },
  );
  it('rejects a rank distribution that exceeds its per-rank allocation', () => {
    const game = new RttrSave(altered(74, 0));
    expect(game.world.military![0]!.editableRanks).toBe(true);
    expect(() => game.export([], [{ id: 21, ranks: general }])).toThrow('invalidChange');
  });
  it('rejects an exhausted object counter before any output is published', () => {
    const { raw, encode } = militaryFixture();
    raw.writeUInt32BE(0xffffffff, 26);
    expect(() =>
      new RttrSave(encode(raw)).export([], [{ id: 21, ranks: [2, 0, 0, 0, 0] }]),
    ).toThrow('invalidChange');
  });
  it.each([
    [9, 'inconsistent'],
    [0xffffffff, 'invalidChange'],
  ] as const)('does not allocate from an unsafe event counter of %i', (next, message) => {
    const { raw, bytes, encode } = militaryFixture();
    raw.writeUInt32BE(next, inspect(bytes).data.timers.nextAt);
    expect(() => new RttrSave(encode(raw)).export([], [{ id: 21, coins: 1 }])).toThrow(message);
  });
  it('requires unique, nonzero event IDs in the manager', () => {
    const { raw, bytes, encode } = militaryFixture();
    const { countAt, nextAt } = inspect(bytes).data.timers;
    raw.writeUInt32BE(0, countAt + 4);
    expect(() => new RttrSave(encode(raw))).toThrow('inconsistent');
    raw.writeUInt32BE(9, countAt + 4);
    raw.writeUInt32BE(2, countAt);
    const duplicate = Buffer.concat([
      raw.subarray(0, nextAt),
      Buffer.of(0, 0, 0, 9),
      raw.subarray(nextAt),
    ]);
    expect(() => new RttrSave(encode(duplicate))).toThrow('inconsistent');
  });
  it('keeps the ID set and high-water mark when changing two resident ranks', () => {
    const { bytes } = militaryFixture();
    const pair = new RttrSave(bytes).export([], [{ id: 21, ranks: [1, 0, 0, 0, 1] }]);
    const changed = new RttrSave(pair).export([], [{ id: 21, ranks: [0, 0, 0, 2, 0] }]);
    const { raw, data } = inspect(changed);
    expect(data.military.get(21)!.record.residents).toEqual([31, 35]);
    expect(raw.readUInt32BE(data.counter)).toBe(35);
    expect(data.objects).toBe(inspect(pair).data.objects);
    expect(data.military.get(21)!.building.ranks).toEqual([0, 0, 0, 2, 0]);
  });
  it('refuses to delete an event bound to a different target', () => {
    const { bytes, encode } = militaryFixture();
    const { raw, data } = inspect(new RttrSave(bytes).export([], [{ id: 21, coins: 1 }]));
    raw.writeUInt32BE(1, data.military.get(21)!.record.promotion + 4);
    expect(() => new RttrSave(encode(raw)).export([], [{ id: 21, coins: 0 }])).toThrow(
      'invalidChange',
    );
  });
  it('requires a single removable link for a promotion timer', () => {
    const { data, raw, file } = inspect(
      new RttrSave(militaryFixture().bytes).export([], [{ id: 21, coins: 1 }]),
    );
    const queue = { ...data.timers, links: new Map<number, number>() };
    const events = new MilitaryEvents(
      queue,
      new DataView(raw.buffer, raw.byteOffset, raw.byteLength),
      file.frame,
      new SnapshotEdits(),
    );
    expect(() => events.update(data.military.get(21)!.record, false, false, true)).toThrow(
      'invalidChange',
    );
  });
  it.each([
    { id: 21, acceptsCoins: false },
    { id: 21, coins: 1 },
  ])('rejects substituted bytes after encoding $id', (change) => {
    const { bytes } = militaryFixture();
    const game = new RttrSave(bytes);
    jest.spyOn(Container.prototype, 'encode').mockReturnValueOnce(new Uint8Array(bytes));
    expect(() => game.export([], [change])).toThrow('verification');
  });
});

describe('Variable-length replacement boundaries', () => {
  it.each([-1, 1.5, NaN, 0x100000000])('rejects invalid counters such as %s', (value) => {
    expect(() => new SnapshotEdits().integer(0, value)).toThrow('invalidChange');
  });
  it('rejects overlaps before they can erase unrelated data', () => {
    const edits = new SnapshotEdits();
    edits.integer(0, 0);
    edits.replace(2, 1, Uint8Array.of(7));
    expect(() => edits.apply(new Uint8Array(4))).toThrow('invalidChange');
  });
  it('rejects a deletion larger than the source', () => {
    const edits = new SnapshotEdits();
    edits.replace(0, 8, new Uint8Array());
    expect(() => edits.apply(new Uint8Array(4))).toThrow('invalidChange');
  });
});
