import { describe, expect, it, jest } from '@jest/globals';
import { BinaryReader } from '../../../src/core/BinaryReader';
import { DosEdits } from '../../../src/core/DosEdits';
import { DosTables } from '../../../src/core/DosTables';
import { GoldMilitaryPatch } from '../../../src/core/GoldMilitaryPatch';
import { PatchPlan } from '../../../src/core/PatchPlan';
import { SaveGame } from '../../../src/core/SaveGame';
import { TransportNetwork } from '../../../src/core/TransportNetwork';
import type { MilitaryChange } from '../../../src/model/MilitaryChange';
import {
  expandGoldTable,
  goldMilitaryFixture,
  goldMilitaryLayout,
} from '../../fixtures/goldMilitary';
import { expectBytes, expectSaveError } from './saveAssertions';

const { order, structures, inventories, goods, garrisons } = goldMilitaryLayout;
const barracks = structures + 28 * 4;
const fortress = structures + 28 * 2;
const tower = structures + 28 * 5;
const player = goldMilitaryFixture().bytes.length - 82578;
const second = player + 10053;
const stock = { id: 0, item: 'boards', value: 527 } as const;
const towerEdit = { id: 5, coins: 3, acceptsCoins: true, ranks: [1, 0, 0, 2, 2] } as const;

/**
 * Apply independent word values without consulting the game decoder.
 * @param bytes - Owned fixture or expected copy.
 * @param patches - Absolute offsets and wanted 16-bit quantities.
 * @returns Nothing. Mutates only the supplied bytes.
 */
function words(bytes: Uint8Array, ...patches: readonly [number, number][]): void {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (const [at, value] of patches) view.setUint16(at, value, true);
}

/**
 * Construct a queue with three requests at a tower, an unrelated worker and
 * the original coin requested by a different post. Only the two undispatched
 * tower orders can be withdrawn by disabling delivery there.
 * @returns Fresh DOS data and the relocated structure address.
 */
function mixedOrders() {
  const bytes = expandGoldTable(order, 6);
  const view = new DataView(bytes.buffer);
  const at = tower + 5 * 12;
  bytes.set([3, 0, 5, 1, 255, 15, 255, 255, 255, 255, 0, 0], order + 12);
  bytes.set([3, 0, 5, 3, 255, 15, 0, 0, 255, 255, 0, 0], order + 24);
  bytes.set([3, 0, 5, 1, 0, 15, 255, 255, 255, 255, 0, 0], order + 36);
  bytes.set(bytes.slice(order + 12, order + 24), order + 60);
  view.setUint32(order - 34 + 16, 5, true);
  view.setUint32(order - 34 + 20, 4, true);
  view.setUint32(order - 34 + 24, 5, true);
  view.setUint32(goods - 34 + 16, 1, true);
  bytes.set([15, 5, 0, 3, 0, 2, 0, 255, 255], goods);
  bytes[at + 4] = 3;
  bytes[at + 8] = 1;
  bytes[at + 16] = 0x31;
  return { bytes, at };
}

/**
 * Set the sentinel and the native free-record fill in expected order bytes.
 * @param bytes - Independent expected file.
 * @param slot - Index in the 12-byte order allocation.
 * @returns Nothing. No other request or header byte is touched.
 */
function release(bytes: Uint8Array, slot: number): void {
  const at = order + slot * 12;
  bytes.fill(255, at, at + 2);
  bytes.fill(0xce, at + 2, at + 12);
}

describe('Gold military export', () => {
  it('changes both tables and the current owners in one copy without moving the player area into a file suffix', () => {
    const { bytes } = goldMilitaryFixture();
    const file = Buffer.concat([bytes, Buffer.from('untouched tail')]);
    const game = SaveGame.open(file);
    const changes = [
      towerEdit,
      { id: 2, ranks: [0, 2, 1, 1, 4], coins: 0 },
      { id: 1, ranks: [0, 1, 0, 0, 0], coins: 2 },
    ] as const;
    const expected = Buffer.from(file);
    expected[tower + 8] = 1;
    expected[tower + 16] = 3;
    expected[fortress + 16] = 0;
    expected[structures + 28 + 16] = 2;
    expected.set([5, 1, 0, 0, 2, 2], garrisons + 39 + 6);
    expected.set([8, 0, 2, 1, 1, 4], garrisons + 52 + 6);
    expected.set([1, 0, 1, 0, 0, 0], garrisons + 26 + 6);
    // The captured fortress and the watchtower belong to the same player.
    words(
      expected,
      [inventories + 2, 527],
      [player + 226, 8],
      [player + 258, 98],
      [player + 306, 12],
      [player + 312, 19],
      [player + 320, 202],
      [second + 226, 12],
      [second + 258, 102],
      [second + 304, 12],
      [second + 308, 14],
      [second + 320, 199],
    );
    const result = game.export([stock], changes);
    expectBytes(result, expected);
    expectBytes(game.export([stock], [...changes].reverse()), expected);
    expectBytes(file.subarray(0, bytes.length), goldMilitaryFixture().bytes);
    const original = game.world
      .military!.filter((b) => b.id !== 4)
      .map(({ id, coins, acceptsCoins, ranks }) => ({
        id,
        coins: coins!,
        acceptsCoins: acceptsCoins!,
        ranks: ranks!,
      }));
    const restored = SaveGame.open(result).export([{ ...stock, value: 22 }], original);
    expectBytes(restored, file);
  });

  it('uses the entire allowed coin capacity after withdrawing the single waiting request', () => {
    const { bytes } = goldMilitaryFixture();
    const expected = bytes.slice();
    expected[barracks + 8] = 5;
    expected[barracks + 4] = 0;
    expected[barracks + 16] = 1;
    release(expected, 0);
    expected.fill(0, order - 34 + 16, order - 34 + 28);
    words(expected, [player + 226, 11], [player + 258, 101]);
    const copy = SaveGame.open(bytes).export([], [{ id: 4, acceptsCoins: false, coins: 1 }]);
    expectBytes(copy, expected);
    expect(SaveGame.open(copy).world.military?.[0]).toMatchObject({
      coins: 1,
      acceptsCoins: false,
      incomingCoins: 0,
      waitingCoins: 0,
    });
  });

  it('withdraws direct requests and preserves dispatched and unrelated orders including their references', () => {
    const { bytes, at } = mixedOrders();
    const game = SaveGame.open(bytes);
    expect(game.world.military?.[2]).toMatchObject({ coins: 1, incomingCoins: 3, waitingCoins: 2 });
    const expected = bytes.slice();
    release(expected, 1);
    release(expected, 5);
    expected[order - 34 + 16] = 3;
    expected[order - 34 + 20] = 1;
    expected[order - 34 + 24] = 3;
    expected[at + 4] = 1;
    expected[at + 8] = 5;
    expected[at + 16] = 0x13;
    words(expected, [player + 60 + 226, 12], [player + 60 + 258, 102]);
    expectSaveError(
      () => game.export([], [{ id: 5, acceptsCoins: false, coins: 4 }]),
      'invalidChange',
    );
    const copy = game.export([], [{ id: 5, acceptsCoins: false, coins: 3 }]);
    expectBytes(copy, expected);
    expect(SaveGame.open(copy).world.military?.[2]).toMatchObject({
      incomingCoins: 1,
      waitingCoins: 0,
      acceptsCoins: false,
      coins: 3,
    });
  });

  it('frees multiple destination queues in one pass regardless of input order', () => {
    const { bytes } = mixedOrders();
    const game = SaveGame.open(bytes);
    const requests = [
      { id: 4, acceptsCoins: false },
      { id: 5, acceptsCoins: false },
    ];
    const copy = game.export([], requests);
    expectBytes(game.export([], requests.reverse()), copy);
    const view = new DataView(copy.buffer);
    expect([16, 20, 24].map((offset) => view.getUint32(order - 34 + offset, true))).toEqual([
      2, 0, 3,
    ]);
    expect(SaveGame.open(copy).world.military?.map((b) => b.incomingCoins)).toEqual([0, 0, 1, 0]);
  });

  it('keeps the original upper nibble on a stock-only change', () => {
    const { bytes, at } = mixedOrders();
    const expected = bytes.slice();
    expected[at + 16] = 0x30;
    words(expected, [player + 60 + 226, 9], [player + 60 + 258, 99]);
    expectBytes(SaveGame.open(bytes).export([], [{ id: 5, coins: 0 }]), expected);
  });

  it.each([
    ['linked harbor', order + 12 + 8, 0],
    ['occupied free cursor', order - 34 + 20, 1],
    ['wrong high-water mark', order - 34 + 24, 4],
  ] as const)(
    'protects the switch for a %s but keeps a safe coin change available',
    (_, offset, value) => {
      const { bytes } = mixedOrders();
      bytes[offset] = value;
      const game = SaveGame.open(bytes);
      expect(game.world.military?.[2]).toMatchObject({
        editableDelivery: false,
        editableCoins: true,
      });
      expectSaveError(
        () => game.export([stock], [{ id: 5, acceptsCoins: false }]),
        'invalidChange',
      );
      expect(SaveGame.open(game.export([], [{ id: 5, coins: 0 }])).world.military?.[2]?.coins).toBe(
        0,
      );
    },
  );

  it.each([
    ['incorrect shipment backlink', goods + 5, 0],
    ['different order owner', order + 24 + 11, 1],
    ['unknown shipment', order + 24 + 6, 3],
    ['overfilled structure', tower + 60 + 16, 0x32],
    ['disabled policy with a waiting coin', tower + 60 + 8, 5],
    ['unknown occupation state', tower + 60 + 7, 0x15],
    ['unknown delivery state', tower + 60 + 8, 0x81],
  ] as const)('locks edits on a post with an %s', (_, offset, value) => {
    const { bytes } = mixedOrders();
    bytes[offset] = value;
    const game = SaveGame.open(bytes);
    expect(game.world.military?.[2]).toMatchObject({
      editableDelivery: false,
      editableCoins: false,
      editableRanks: false,
      editableCount: false,
    });
    expectSaveError(() => game.export([], [{ id: 5, ranks: [1, 0, 0, 0, 0] }]), 'invalidChange');
  });

  it('keeps a newly finished empty building visible without allowing manual occupation', () => {
    const { bytes } = goldMilitaryFixture();
    bytes.fill(0, garrisons + 6, garrisons + 12);
    const game = SaveGame.open(bytes);
    expect(game.world.military?.[0]).toMatchObject({
      present: 0,
      editableRanks: false,
      editableCoins: false,
    });
    expectSaveError(() => game.export([], [{ id: 4, ranks: [1, 0, 0, 0, 0] }]), 'invalidChange');
  });

  it.each([
    ['unknown structure', [{ id: 3, coins: 1 }]],
    [
      'duplicate request',
      [
        { id: 5, coins: 2 },
        { id: 5, coins: 1 },
      ],
    ],
    ['missing ranks', [{ id: 5, ranks: [1] }]],
    ['negative count', [{ id: 1, ranks: [-1, 2, 0, 0, 0] }]],
    ['fractional count', [{ id: 5, ranks: [1.5, 0, 0, 0, 0] }]],
    ['last resident', [{ id: 1, ranks: [0, 0, 0, 0, 0] }]],
    ['occupied reserve', [{ id: 2, ranks: [0, 0, 0, 0, 9] }]],
    ['above capacity', [{ id: 1, coins: 3 }]],
    ['fractional coin', [{ id: 1, coins: 1.9 }]],
    ['not a number', [{ id: 1, coins: NaN }]],
    ['numeric switch', [{ id: 1, acceptsCoins: 1 }]],
    ['array-like object', [{ id: 2, ranks: '12345' }]],
  ] as const)('rejects the whole batch for %s', (_, commands) => {
    const { bytes } = goldMilitaryFixture();
    const game = SaveGame.open(bytes);
    expectSaveError(
      () => game.export([stock], commands as readonly MilitaryChange[]),
      'invalidChange',
    );
    expectBytes(bytes, goldMilitaryFixture().bytes);
  });

  it('ignores a redundant military command only if the batch still has a real change', () => {
    const game = SaveGame.open(goldMilitaryFixture().bytes);
    const redundant = [{ id: 5, coins: 2 }];
    expectSaveError(() => game.export([], redundant), 'invalidChange');
    expectBytes(game.export([stock], redundant), game.export([stock]));
  });

  it.each([226, 258, 304, 320])(
    'rejects a 16-bit overflow at player offset %i before modifying storage',
    (offset) => {
      const { bytes } = goldMilitaryFixture();
      words(bytes, [player + offset, 65535]);
      expectSaveError(() => SaveGame.open(bytes).export([stock], [towerEdit]), 'invalidChange');
    },
  );

  it('clamps a debit to available global stock and applies only that debit to the aggregate', () => {
    const { bytes } = goldMilitaryFixture();
    words(bytes, [player + 226, 1], [player + 310, 0]);
    const copy = SaveGame.open(bytes).export([], [{ id: 5, coins: 0, ranks: [0, 1, 0, 0, 1] }]);
    const view = new DataView(copy.buffer);
    expect([226, 258, 310, 320].map((offset) => view.getUint16(player + offset, true))).toEqual([
      0, 99, 0, 200,
    ]);
  });

  it('combines owner deltas before checking overflow or clamping depleted stock', () => {
    const { bytes } = goldMilitaryFixture();
    words(bytes, [player + 226, 65535], [player + 306, 0]);
    const commands = [towerEdit, { id: 2, coins: 2, ranks: [1, 3, 1, 1, 2] }];
    const game = SaveGame.open(bytes);
    const copy = game.export([], commands);
    expectBytes(game.export([], commands.reverse()), copy);
    const view = new DataView(copy.buffer);
    expect(view.getUint16(player + 226, true)).toBe(65535);
    expect(view.getUint16(player + 306, true)).toBe(0);
  });

  it.each([player + 226, tower + 16, garrisons + 39 + 7, garrisons + 39 + 5, player + 10011])(
    'rejects an incorrect military byte at %i even if a decoder could still open it',
    (offset) => {
      const { bytes } = goldMilitaryFixture();
      const game = SaveGame.open(bytes);
      const corrupted = game.export([], [towerEdit]);
      corrupted[offset] = corrupted[offset]! ^ 1;
      jest.spyOn(PatchPlan.prototype, 'apply').mockReturnValueOnce(corrupted);
      expectSaveError(() => game.export([], [towerEdit]), 'verification');
    },
  );

  it('checks the decoded identity and contents independently of the byte diff', () => {
    const { bytes } = goldMilitaryFixture();
    const game = SaveGame.open(bytes);
    const reader = new BinaryReader(bytes);
    TransportNetwork.read(reader);
    const plan = new GoldMilitaryPatch(
      new DosTables(reader),
      game.world.military!,
      [towerEdit],
      new DosEdits(),
    );
    const revised = SaveGame.open(game.export([], [towerEdit])).world.military!;
    expectSaveError(() => plan.verify(revised.slice(1)), 'verification');
    expectSaveError(() => plan.verify([...revised].reverse()), 'verification');
    expectSaveError(() => plan.verify(game.world.military), 'verification');
  });
});
