import { extras, workers } from '../model/extra';
import { ranks } from '../model/items';
import type { StockKey } from '../model/StockKey';
import type { Container } from './Container';

// In wire order. Empty water and the three faction shield aliases have no stock of their own.
const goods = [
  'beer',
  'tongs',
  'hammers',
  'axes',
  'saws',
  'pickaxes',
  'shovels',
  'crucibles',
  'rods',
  'scythes',
  null,
  'water',
  'cleavers',
  'rollingPins',
  'bows',
  'boats',
  'swords',
  'iron',
  'flour',
  'fish',
  'bread',
  'shields',
  'logs',
  'boards',
  'stones',
  null,
  null,
  'grain',
  'coins',
  'gold',
  'ironOre',
  'coal',
  'ham',
  'pigs',
  null,
] as const;
const jobs = [
  ...workers.slice(0, 21),
  ...ranks,
  ...workers.slice(21, 25),
  null,
  'charcoalBurners',
] as const;

/** Build a positional key table. Disabled fields still occupy space on disk.
 * @param modern - Whether the snapshot contains wine and leather records.
 * @param options - Production chains enabled for this particular match.
 * @returns One entry per serialized inventory row, null for protected rows.
 */
export function layout(
  modern: boolean,
  options: Container['options'],
): readonly (StockKey | null)[] {
  if (!modern) return [...goods, ...jobs];
  const chains = extras.map((key, i) => ((i < 2 ? options.wine : options.leather) ? key : null));
  const roles = workers
    .slice(26)
    .map((key, i) => ((i < 3 ? options.wine : options.leather) ? key : null));
  return [...goods, ...chains, ...jobs, ...roles];
}
