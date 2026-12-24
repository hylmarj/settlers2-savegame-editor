import type { StockKey } from './StockKey';

/** Assigned defenders and the requested defence quota of one rank. */
export interface RankReserve {
  /** Defenders already withheld from the available inventory, from 0 to 15. */
  readonly assigned: number;
  /** Desired reserve for this rank. Editing inventory never changes this setting. */
  readonly target: number;
}

/** The Gold HQ keeps its defenders outside the stock available for dispatch. */
export type HeadquartersReserve = Readonly<Partial<Record<StockKey, RankReserve>>>;
