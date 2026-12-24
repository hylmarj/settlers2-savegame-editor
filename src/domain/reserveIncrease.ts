import type { Building } from '../model/Building';
import type { StockKey } from '../model/StockKey';

/**
 * Determine how many additional defenders a free-stock edit supplies.
 * DOS transfers soldiers from free stock until the requested defence quota
 * is met. Fill only a shortfall for a changed, positive rank. Never disband
 * guards, adjust the player's quota or fill an untouched rank.
 * @param building - Original storage record, including any Gold HQ reserves.
 * @param item - Storage field being previewed or exported.
 * @param value - Requested free stock, or null during incomplete typing.
 * @returns Additional guards, separate from the requested free stock.
 * @example reserveIncrease(hq, 'generals', 100) // 1 if zero of one is assigned
 */
export function reserveIncrease(building: Building, item: StockKey, value: number | null): number {
  const reserve = building.hqReserve?.[item];
  if (!reserve || !value || value === building.stock[item]) return 0;
  return Math.max(0, reserve.target - reserve.assigned);
}
