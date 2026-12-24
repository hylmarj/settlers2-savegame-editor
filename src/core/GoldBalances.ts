import type { MilitaryBuilding } from '../model/MilitaryBuilding';
import type { DosEdits } from './DosEdits';
import type { DosTables } from './DosTables';
import { SaveError } from './SaveError';

const PLAYER_SIZE = 10053;
const COINS = 226;
const GOODS = 258;
const FIRST_RANK = 304;
const PEOPLE = 320;

/**
 * Add the signed change for one stock type and its parent total. DOS clamps
 * spending to current stock, so a save with old uncounted warehouse edits
 * cannot wrap a zero balance to 65535.
 * @param tables - Verified table layout and player records.
 * @param edits - Current export transaction.
 * @param at - Absolute address of a current per-player quantity.
 * @param delta - Signed change summed across all edited posts.
 * @returns Actual change to carry into the owner's aggregate count.
 * @throws SaveError on a 16-bit credit overflow.
 */
function adjust(tables: DosTables, edits: DosEdits, at: number, delta: number): number {
  const before = tables.reader.word(at);
  const after = Math.max(0, before + delta);
  if (after > 65535) throw new SaveError('invalidChange');
  edits.word(at, after);
  return after - before;
}

/** Credit and debit net changes by present owner. Historical production
 * and recruitment statistics are distinct from the current stock words.
 */
export class GoldBalances {
  /** Coin and five rank deltas, indexed by player rather than edit order. */
  private readonly changes = new Map<number, number[]>();

  /**
   * Account for both sides of each promotion without making the outcome
   * depend on which building was selected first.
   * @param before - Imported post with a verified garrison and coin stock.
   * @param after - Absolute, validated target state of the same post.
   * @returns Nothing. Player totals are applied only after the last edit.
   */
  add(before: MilitaryBuilding, after: MilitaryBuilding): void {
    const delta = this.changes.get(before.owner) ?? [0, 0, 0, 0, 0, 0];
    delta[0] = delta[0]! + after.coins! - before.coins!;
    before.ranks!.forEach((value, i) => {
      delta[i + 1] = delta[i + 1]! + after.ranks![i]! - value;
    });
    this.changes.set(before.owner, delta);
  }

  /**
   * The original engine adjusts the goods and personnel totals separately.
   * Keep all other player words, including historical counters, unchanged.
   * @param tables - Original layout, with the player block after the final table.
   * @param edits - Current export transaction.
   * @returns Nothing. Every touched quantity is checked before export.
   */
  write(tables: DosTables, edits: DosEdits): void {
    for (const [owner, [coins, ...ranks]] of this.changes) {
      const base = tables.players + owner * PLAYER_SIZE;
      const goods = adjust(tables, edits, base + COINS, coins!);
      adjust(tables, edits, base + GOODS, goods);
      let people = 0;
      ranks.forEach((value, i) => {
        people += adjust(tables, edits, base + FIRST_RANK + i * 2, value);
      });
      adjust(tables, edits, base + PEOPLE, people);
    }
  }
}
