import { describe, expect, it } from '@jest/globals';
import { SaveGame } from '../../../src/core/SaveGame';
import { dictionaries, languages } from '../../../src/i18n/locale';
import { goldStockKeys } from '../../../src/core/stockOffsets';
import { inventoryLabels } from '../../../src/ui/inventoryLabels';
import { createSave } from '../../fixtures/createSave';
import { inventoryContract } from '../../fixtures/inventoryContract';
import { altered, expectBytes, slot } from './saveAssertions';

describe('Inventory labels and byte positions', () => {
  it('covers each editable item and each address exactly once', () => {
    const keys = new Set(inventoryContract.map(([item]) => item));
    expect(keys).toEqual(new Set(goldStockKeys));
    expect(keys.size).toBe(inventoryContract.length);
    expect(goldStockKeys).toHaveLength(keys.size);
    expect(inventoryContract.map(([, offset]) => offset).sort((a, b) => a - b)).toEqual(
      Array.from({ length: 61 }, (_, i) => 2 * i),
    );
  });

  it.each(inventoryContract)(
    'associates %s at byte %i with the correct label in every language',
    (item, offset, labels) => {
      for (const locale of languages) {
        expect(inventoryLabels(dictionaries[locale], 'gold')[item]).toBe(labels[locale]);
      }
      const game = SaveGame.open(createSave());
      const copy = game.export([{ id: 3, item, value: 513 }]);
      const independent = altered([slot(3, offset), 513]);
      expectBytes(copy, independent);
      const warehouse = SaveGame.open(independent).world.buildings.find((b) => b.id === 3);
      expect(warehouse?.stock[item]).toBe(513);
    },
  );
});
