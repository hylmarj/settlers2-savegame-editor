/** Commands available in a military batch. Filling a post never retrains its residents. */
export type PostOperation =
  | 'addCoin'
  | 'fillCoins'
  | 'clearCoins'
  | 'enableCoins'
  | 'disableCoins'
  | 'addSoldier'
  | 'fillRanks'
  | 'generals'
  | 'privates'
  | 'oneDefender'
  | 'addArmor'
  | 'fillArmor'
  | 'clearArmor'
  | 'enableArmor'
  | 'disableArmor';

/** One quantity per action for both the numeric preview and its localized labels.
 * Promotions count soldiers of the target rank, not everyone at the post. */
export const postMeasure = {
  addCoin: 'coins',
  fillCoins: 'coins',
  clearCoins: 'coins',
  enableCoins: 'acceptsCoins',
  disableCoins: 'acceptsCoins',
  addSoldier: 'present',
  fillRanks: 'present',
  generals: 'generals',
  privates: 'privates',
  oneDefender: 'present',
  addArmor: 'armor',
  fillArmor: 'armor',
  clearArmor: 'armor',
  enableArmor: 'acceptsArmor',
  disableArmor: 'acceptsArmor',
} as const satisfies Record<PostOperation, string>;

/** Fields visible in the before and after columns of a military preview. */
export type PostMeasure = (typeof postMeasure)[PostOperation];
