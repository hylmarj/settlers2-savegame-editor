import { describe, expect, it } from '@jest/globals';
import { SaveGame } from '../../../src/core/SaveGame';
import { dictionaries, languages } from '../../../src/i18n/locale';
import { itemIds } from '../../../src/model/items';
import { createSave } from '../../fixtures/createSave';
import { inventoryContract } from '../../fixtures/inventoryContract';
import { altered, expectBytes, slot } from './saveAssertions';

describe('Inventory labels and byte positions', () => {
  it('covers each editable item and each address exactly once', () => {
    const keys = new Set(inventoryContract.map(([item]) => item));
    expect(keys).toEqual(new Set(itemIds));
    expect(keys.size).toBe(inventoryContract.length);
    expect(itemIds).toHaveLength(keys.size);
    expect(new Set(inventoryContract.map(([, offset]) => offset)).size).toBe(
      inventoryContract.length,
    );
  });

  it.each(inventoryContract)(
    'associates %s at byte %i with the correct label in every language',
    (item, offset, labels) => {
      for (const locale of languages) {
        expect(dictionaries[locale].items[item]).toBe(labels[locale]);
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
