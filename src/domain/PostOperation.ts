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
