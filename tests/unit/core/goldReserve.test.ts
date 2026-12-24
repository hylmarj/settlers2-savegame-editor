import { describe, expect, it, jest } from '@jest/globals';
import { PatchPlan } from '../../../src/core/PatchPlan';
import { SaveGame } from '../../../src/core/SaveGame';
import { reserveFixture } from '../../fixtures/goldHeadquarters';
import { createSave, fixtureLayout } from '../../fixtures/createSave';
import { expectBytes, expectSaveError } from './saveAssertions';

// Physical order and byte addresses are intentional independent expectations.
const rows = [
  ['privates', 106, 20],
  ['corporals', 108, 21],
  ['sergeants', 110, 22],
  ['officers', 112, 23],
  ['generals', 114, 24],
] as const;

describe('Gold headquarters defenders', () => {
  it.each(rows)(
    'keeps the requested %s available for every packed reserve byte',
    (item, word, offset) => {
      const { bytes, structures, inventories } = reserveFixture();
      const at = structures + offset;
      for (let packed = 0; packed <= 255; packed++) {
        bytes[at] = packed;
        const game = SaveGame.open(bytes);
        const value = packed % 2 ? 100 : 200;
        const copy = game.export([{ id: 2, item, value }]);
        const target = Math.floor(packed / 16);
        const assigned = packed % 16;
        const expected = Buffer.from(bytes);
        expected.writeUInt16LE(value, inventories + 2 * 141 + word);
        // A surplus is left intact even in a malformed or transitional save.
        if (assigned < target) expected[at] = packed + target - assigned;
        expectBytes(copy, expected);
        expect(bytes[at]).toBe(packed);
      }
    },
  );

  it.each([
    { from: 18, to: 0, after: 0x30 },
    { from: 18, to: 18, after: 0x30 },
    { from: 18, to: 1, after: 0x33 },
    { from: 18, to: 9999, after: 0x33 },
  ])('handles $from to $to free soldiers without changing another rank', ({ from, to, after }) => {
    const { bytes, second, inventories } = reserveFixture();
    const slot = inventories + 2 * 141;
    bytes[second] = 0x30;
    expect(new DataView(bytes.buffer).getUint16(slot + 106, true)).toBe(from);
    const expected = Buffer.from(bytes);
    expected.writeUInt16LE(to, slot + 106);
    expected.writeUInt16LE(93, slot + 2);
    expected[second] = after;
    const game = SaveGame.open(bytes);
    expectBytes(
      game.export([
        { id: 2, item: 'privates', value: to },
        { id: 2, item: 'boards', value: 93 },
      ]),
      expected,
    );
  });

  it.each([
    ['warehouse', 4, 0],
    ['harbor', 5, 3],
  ] as const)('leaves %s settings alone', (_, id, building) => {
    const bytes = createSave();
    const at = fixtureLayout.structures + 28 * building + 20;
    bytes.fill(0x10, at, at + 5);
    const expected = Buffer.from(bytes);
    expected.writeUInt16LE(100, fixtureLayout.inventories + 141 * id + 114);
    expectBytes(SaveGame.open(bytes).export([{ id, item: 'generals', value: 100 }]), expected);
  });

  it('rejects a matching inventory word with an omitted guard update', () => {
    const { bytes, inventories } = reserveFixture();
    const incomplete = bytes.slice();
    incomplete[inventories + 114] = 100;
    jest.spyOn(PatchPlan.prototype, 'apply').mockReturnValueOnce(incomplete);
    expectSaveError(
      () => SaveGame.open(bytes).export([{ id: 0, item: 'generals', value: 100 }]),
      'verification',
    );
  });
});
