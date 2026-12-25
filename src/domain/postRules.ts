import type { MilitaryBuilding } from '../model/MilitaryBuilding';
import type { MilitaryChange } from '../model/MilitaryChange';

/**
 * Subtract claims on beds as well as physically present soldiers. An unknown
 * count must never be treated as free space.
 * @param post - Current post revision, including pending edits.
 * @returns Available places or null when the decoder could not account for them.
 */
export function vacancies(post: MilitaryBuilding): number | null {
  if (post.present === null || post.reserved === null) return null;
  return Math.max(0, post.capacity - post.present - post.reserved);
}

/**
 * Reserve room for deliveries before offering coin amounts.
 * @param post - The post and its outstanding coin orders.
 * @returns Highest selectable amount, or zero without reliable order data.
 */
export function coinLimit(post: MilitaryBuilding): number {
  if (post.coinCapacity === null || post.incomingCoins === null) return 0;
  return Math.max(0, post.coinCapacity - post.incomingCoins);
}

/**
 * Keep a shelf free for each armor order. Missing capacities grant no space.
 * @param post - Current garrison and verified equipment reservations.
 * @returns Largest safe on-site stock of spare suits.
 */
export function armorLimit(post: MilitaryBuilding): number {
  if (post.armorCapacity === undefined || post.incomingArmor === undefined) return 0;
  return Math.max(0, post.armorCapacity - post.incomingArmor);
}

/**
 * Keep armor permissions independent from coin and troop permissions. Do
 * not add equipment properties to a Gold or pre-leather snapshot.
 * @param post - Existing revision and read permissions.
 * @param change - Requested quantities or delivery switch.
 * @returns Equipment fields supplied by this command only.
 * @throws RangeError when a field is protected or an order would lose its place.
 */
function equipmentUpdate(post: MilitaryBuilding, change: MilitaryChange) {
  const { armor, acceptsArmor } = change;
  if (
    armor !== undefined &&
    (!post.editableArmor ||
      !Number.isInteger(armor) ||
      armor < (post.minimumArmor ?? 0) ||
      armor > armorLimit(post))
  )
    throw new RangeError('Invalid armor stock');
  if (
    acceptsArmor !== undefined &&
    (!post.editableArmorDelivery || typeof acceptsArmor !== 'boolean')
  )
    throw new RangeError('Protected armor orders');
  return {
    ...(armor !== undefined && { armor }),
    ...(acceptsArmor !== undefined && { acceptsArmor }),
  };
}

/**
 * A Gold delivery switch can cancel requests waiting at the entrance. Goods
 * on the road still need a free slot. Keep this calculation independent of
 * the order in which the user changes stock and the delivery switch.
 * @param post - Current garrison revision.
 * @param enabled - Desired policy. Omit to keep the current order count.
 * @returns Expected order count after the toggle, or the unchanged value.
 * @throws RangeError for a protected policy or inconsistent order counts.
 */
function outstanding(post: MilitaryBuilding, enabled?: boolean): number | null {
  if (enabled === undefined) return post.incomingCoins;
  if (!post.editableDelivery || typeof enabled !== 'boolean' || post.incomingCoins === null)
    throw new RangeError('Protected deliveries');
  if (enabled === post.acceptsCoins) return post.incomingCoins;
  const waiting = post.waitingCoins ?? 0;
  const count = post.incomingCoins + (enabled ? waiting : -waiting);
  if (count < 0) throw new RangeError('Missing coin request');
  return count;
}

/**
 * Check a standalone toggle against the current draft. Reinstating cancelled
 * orders may require removing coins the user added after closing deliveries.
 * @param post - Post with its current stock and remaining orders.
 * @returns True when the switch can be used without changing stock first.
 */
export function canToggleDelivery(post: MilitaryBuilding): boolean {
  if (!post.editableDelivery || post.coins === null) return false;
  const restored = post.acceptsCoins ? 0 : (post.waitingCoins ?? 0);
  return post.coins + restored <= coinLimit(post);
}

/**
 * Require a legal five-rank distribution under both the building limit and
 * the player's allocation settings. Never leave an occupied outpost empty.
 * @param post - Decoder capabilities and original allocation.
 * @param counts - Proposed counts ordered from private to general.
 * @returns Number of soldiers after the edit.
 * @throws RangeError for a protected garrison or an illegal distribution.
 */
function checkTroops(post: MilitaryBuilding, counts: readonly number[]): number {
  if (!post.editableRanks || post.reserved === null || counts.length !== 5)
    throw new RangeError('Protected garrison');
  let total = 0;
  for (const [index, count] of counts.entries()) {
    if (
      !Number.isInteger(count) ||
      count < (post.armoredRanks?.[index] ?? 0) ||
      count > (post.rankLimits?.[index] ?? post.capacity)
    )
      throw new RangeError('Invalid rank count');
    total += count;
  }
  if (total < 1 || total + post.reserved > post.capacity)
    throw new RangeError('Invalid garrison size');
  if (total !== post.present && !post.editableCount) throw new RangeError('Fixed garrison size');
  return total;
}

/**
 * Validate all fields before creating an immutable revision. The writer
 * independently checks object identities and the combined player balances.
 * @param post - Current revision in this session.
 * @param change - Absolute targets for one or more controls.
 * @returns A new post with all requested values.
 * @throws RangeError before any change if a target is invalid or protected.
 */
export function revisePost(post: MilitaryBuilding, change: MilitaryChange): MilitaryBuilding {
  const { coins, acceptsCoins, ranks } = change;
  const incomingCoins = outstanding(post, acceptsCoins);
  const target = coins ?? post.coins;
  if (
    coins !== undefined &&
    (!post.editableCoins || !Number.isInteger(coins) || coins < (post.minimumCoins ?? 0))
  )
    throw new RangeError('Invalid coin quantity');
  if (
    (acceptsCoins !== undefined || coins !== undefined) &&
    (target === null || target > coinLimit({ ...post, incomingCoins }))
  )
    throw new RangeError('Insufficient room for orders');
  const present = ranks === undefined ? post.present : checkTroops(post, ranks);
  return Object.freeze({
    ...post,
    ...equipmentUpdate(post, change),
    coins: target,
    incomingCoins,
    acceptsCoins: acceptsCoins ?? post.acceptsCoins,
    present,
    ranks: ranks === undefined ? post.ranks : Object.freeze([...ranks]),
  });
}

/**
 * Compare by value so restoring a single field removes its writer command.
 * @param before - Imported post or previous revision.
 * @param after - Validated target for the same building.
 * @returns Only fields that differ, or undefined for a clean post.
 */
export function postDifference(
  before: MilitaryBuilding,
  after: MilitaryBuilding,
): MilitaryChange | undefined {
  const coins = after.coins !== before.coins;
  const delivery = after.acceptsCoins !== before.acceptsCoins;
  const troops =
    after.ranks !== before.ranks && after.ranks!.some((n, i) => n !== before.ranks![i]);
  const armor = after.armor !== before.armor;
  const armorDelivery = after.acceptsArmor !== before.acceptsArmor;
  if (!coins && !delivery && !troops && !armor && !armorDelivery) return;
  return Object.freeze({
    id: before.id,
    ...(coins && { coins: after.coins! }),
    ...(delivery && { acceptsCoins: after.acceptsCoins! }),
    ...(armor && { armor: after.armor! }),
    ...(armorDelivery && { acceptsArmor: after.acceptsArmor! }),
    ...(troops && { ranks: after.ranks! }),
  });
}
