import { describe, expect, it } from '@jest/globals';
import { SaveGame } from '../../../src/core/SaveGame';
import type { Change } from '../../../src/model/Change';
import { createDenseSave, denseInventoryStart } from '../../fixtures/createDenseSave';
import { createSave } from '../../fixtures/createSave';
import { goldMarker } from '../../fixtures/goldWords';
import { inventoryContract } from '../../fixtures/inventoryContract';
import { expectBytes, slot } from './saveAssertions';

/**
 * Generate reproducible indices without changing global Math.random. The
 * 32-bit recurrence uses the same integer arithmetic on every test runner.
 * @param seed - Unsigned starting state printed in the test name.
 * @returns A function drawing integers from zero up to the exclusive bound.
 */
function sequence(seed: number): (bound: number) => number {
  let state = seed;
  return (bound) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 2 ** 32) * bound);
  };
}

/**
 * Draw a batch without replacement. Calculate the expected file independently
 * of the decoder, inventory display order and production limit functions.
 * @param seed - State for the selection order, batch size and quantities.
 * @returns Distinct edits and a byte-for-byte reference for one export.
 */
function sampleBatch(seed: number) {
  const draw = sequence(seed);
  const fields = [0, 1, 3, 4, 5].flatMap((id) =>
    inventoryContract.map(([item, offset]) => ({ id, item, offset })),
  );
  const count = 1 + draw(fields.length);
  const expected = createSave();
  const view = new DataView(expected.buffer);
  const changes: Change[] = [];
  for (let i = 0; i < count; i++) {
    // Partial Fisher-Yates shuffle. The prefix contains previously selected fields.
    const index = i + draw(fields.length - i);
    const field = fields[index]!;
    fields[index] = fields[i]!;
    fields[i] = field;
    const { id, item, offset } = field;
    const address = slot(id, offset);
    const range = offset >= 106 && offset <= 114 ? 10000 : 30001;
    let value = draw(range);
    if (value === view.getUint16(address, true)) value = (value + 1) % range;
    view.setUint16(address, value, true);
    changes.push({ id, item, value });
  }
  return { changes, expected };
}

describe('Batch export', () => {
  const seeds = Array.from({ length: 32 }, (_, i) => Math.imul(i + 1, 0x9e3779b9) >>> 0);

  it.each(seeds)('writes only the sampled words for seed %i', (seed) => {
    const source = createSave();
    const game = SaveGame.open(source);
    const { changes, expected } = sampleBatch(seed);
    expectBytes(game.export(changes), expected);
    expectBytes(source, createSave());
  });

  it('updates all 12,200 fields across eight players with no free storage slots', () => {
    const source = createDenseSave();
    const game = SaveGame.open(source);
    const expected = source.slice();
    const view = new DataView(expected.buffer);
    expect(game.world.skipped).toBe(0);
    expect(game.world.buildings.map((b) => [b.id, b.owner, b.buildingId])).toEqual(
      Array.from({ length: 200 }, (_, id) => [id, id % 8, 199 - id]),
    );
    const changes: Change[] = [];
    for (let id = 0; id < 200; id++) {
      for (const [item, offset] of inventoryContract) {
        const at = denseInventoryStart + id * 141 + offset;
        const value = goldMarker(id, offset, view.getUint16(at, true));
        changes.push({ id, item, value });
        view.setUint16(at, value, true);
      }
    }
    expect(new Set(changes.map(({ value }) => value)).size).toBe(12200);
    expectBytes(game.export(changes), expected);
    expectBytes(source, createDenseSave());
  });
});
