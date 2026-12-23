import { describe, expect, it } from '@jest/globals';
import { openSave } from '../../src/core/openSave';
import { dictionaries, languages } from '../../src/i18n/locale';
import type { StockKey } from '../../src/model/StockKey';
import { inventoryLabels } from '../../src/ui/inventoryLabels';
import { rttrFixture } from '../fixtures/rttr';
import { rttrVocabulary } from '../fixtures/rttrVocabulary';

/**
 * Give every physical inventory row its own value before parsing. The decoder
 * must locate each count independently of the expected labels and UI order.
 * @returns The first headquarters stock, including both optional production chains.
 */
function numberedStock() {
  const { bytes } = rttrFixture({
    version: 15,
    wine: true,
    leather: true,
    packed: false,
    /**
     * Number both counters in every row of the first headquarters.
     * @param raw - Uncompressed snapshot buffer owned by this test fixture.
     * @param locations - Start offsets of the inventory tables by object id.
     * @returns Nothing. The fixture encodes the modified buffer after this call.
     */
    mutate(raw, locations) {
      // Snapshot 15 has 40 goods and 38 job slots. Preserve the settings byte
      // and the separate armored soldier counters after the warehouse table.
      for (let row = 0; row < 78; row++) {
        const offset = locations[1]! + 9 * row;
        raw.writeUInt32BE(100 + row, offset);
        raw.writeUInt32BE(100 + row, offset + 4);
      }
    },
  });
  return openSave(bytes).world.buildings.find((building) => building.id === 1)!.stock;
}

describe('Return to the Roots warehouse vocabulary', () => {
  const keys = Object.keys(rttrVocabulary) as StockKey[];
  const stock = numberedStock();

  it('covers every editable row exactly once with both add-ons enabled', () => {
    expect(keys).toHaveLength(73);
    expect(new Set(keys.map((key) => rttrVocabulary[key].row)).size).toBe(keys.length);
    expect(Object.keys(stock).sort()).toEqual([...keys].sort());
  });

  it.each(languages)('matches each physical row to a distinct reviewed label in %s', (locale) => {
    const actual = inventoryLabels(dictionaries[locale], 'rttr');
    const names = new Set<string>();
    for (const key of keys) {
      const { row, labels } = rttrVocabulary[key];
      expect({ key, quantity: stock[key], name: actual[key] }).toEqual({
        key,
        quantity: 100 + row,
        name: labels[locale],
      });
      const name = actual[key].trim().normalize('NFC').toLocaleLowerCase(locale);
      expect(name).not.toBe('');
      expect(names).not.toContain(name);
      names.add(name);
    }
  });
});
