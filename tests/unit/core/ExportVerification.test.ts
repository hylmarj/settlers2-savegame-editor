import { describe, it, jest } from '@jest/globals';
import { PatchPlan } from '../../../src/core/PatchPlan';
import { SaveGame } from '../../../src/core/SaveGame';
import { createSave } from '../../fixtures/createSave';
import { altered, expectBytes, expectSaveError, slot } from './saveAssertions';

describe('SaveGame.export verification', () => {
  const boards = [slot(0, 2), 513] as const;
  const generals = [slot(5, 114), 777] as const;
  const edits = [
    { id: 0, item: 'boards', value: 513 },
    { id: 5, item: 'generals', value: 777 },
  ] as const;

  it.each([
    {
      defect: 'an unintended change to a worker',
      output: altered(boards, generals, [slot(1, 62), 5]),
    },
    {
      defect: 'a wrong value at the requested address',
      output: altered([slot(0, 2), 514], generals),
    },
    { defect: 'only the low byte of a requested word', output: altered([slot(0, 2), 1], generals) },
    { defect: 'no edits', output: createSave() },
    { defect: 'one missing edit in a batch', output: altered(boards) },
    {
      defect: 'an edit redirected to another player',
      output: altered([slot(1, 2), 513], generals),
    },
    {
      defect: 'an extra byte past the final table',
      output: Buffer.concat([altered(boards, generals), Buffer.of(0)]),
    },
  ])('refuses to return a candidate with $defect', ({ output }) => {
    const source = createSave();
    const game = SaveGame.open(source);
    // Simulate a writer regression and let the public export path perform every check.
    jest.spyOn(PatchPlan.prototype, 'apply').mockReturnValueOnce(output);
    expectSaveError(() => game.export(edits), 'verification');
    expectBytes(source, createSave());
    expectBytes(game.export(edits), altered(boards, generals));
  });
});
