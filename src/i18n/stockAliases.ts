import type { StockKey } from '../model/StockKey';

/**
 * Exact lookup terms after folding accents and case. A short query must not
 * match hidden synonyms. In particular, "donkey" should lead to the pack
 * animal even though the breeder's title starts with the same word.
 * Keep edition-specific terms such as Ham in the game catalogs.
 */
export const stockAliases: ReadonlyMap<string, StockKey> = new Map<string, StockKey>([
  ['prkno', 'boards'],
  ['prken', 'boards'],
  ['plank', 'boards'],
  ['planks', 'boards'],
  ['drevo', 'logs'],
  ['klada', 'logs'],
  ['wood', 'logs'],
  ['logs', 'logs'],
  ['osel', 'packDonkeys'],
  ['osla', 'packDonkeys'],
  ['osli', 'packDonkeys'],
  ['oslu', 'packDonkeys'],
  ['osly', 'packDonkeys'],
  ['donkey', 'packDonkeys'],
  ['donkeys', 'packDonkeys'],
  ['stavitelu', 'builders'],
  ['vojiny', 'privates'],
  ['vojinu', 'privates'],
  ['generaly', 'generals'],
  ['generalu', 'generals'],
  ['zlatky', 'coins'],
  ['zlatka', 'coins'],
  ['minci', 'coins'],
  ['zbroj', 'armor'],
  ['zbroje', 'armor'],
  ['zbroji', 'armor'],
  ['brneni', 'armor'],
  ['armour', 'armor'],
]);
