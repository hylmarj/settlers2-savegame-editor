import { describe, expect, it } from '@jest/globals';
import { demoWorld } from '../../../src/app/Demo';
import type { MilitaryBuilding } from '../../../src/model/MilitaryBuilding';
import type { PostOperation } from '../../../src/domain/PostOperation';
import { preparePostBatch } from '../../../src/domain/preparePostBatch';
import { postBatchLabel } from '../../../src/ui/postBatchLabels';
import { en } from '../../../src/i18n/en';
import { batch } from '../../../src/i18n/batch';
import { languages } from '../../../src/i18n/Language';

/**
 * Generate feedback from a real proposal. Cases must reach their restriction
 * through the same validation used by an individual military edit.
 * @param action - Recruitment uses rank 4 (general).
 * @param changes - Effective quantities and permissions of one guardhouse.
 * @returns Formatted outcome in the default language.
 */
function describeAction(action: PostOperation, changes: Partial<MilitaryBuilding>) {
  const post: MilitaryBuilding = {
    ...demoWorld().military![1]!,
    armor: 2,
    armorCapacity: 2,
    incomingArmor: 0,
    editableArmor: true,
    editableArmorDelivery: true,
    acceptsArmor: false,
    ...changes,
  };
  const { preview } = preparePostBatch([post], 0, action, 4);
  return postBatchLabel(preview.rows[0]!, action, post, 'rttr', en);
}

describe('Military batch details', () => {
  it.each([
    ['fillCoins', { coins: 2 }, 'No free space'],
    ['addCoin', { incomingCoins: 1 }, 'Coins on order 1'],
    ['fillArmor', {}, 'No free space'],
    ['addArmor', { armor: 1, incomingArmor: 1 }, 'Armor on order 1'],
    ['fillRanks', { reserved: 1 }, 'Reserved places 1'],
    ['addSoldier', { present: 3, ranks: [3, 0, 0, 0, 0] }, 'No free space'],
    ['disableArmor', {}, 'Armor deliveries Off · Unchanged'],
    ['enableArmor', {}, 'Armor deliveries Off → On'],
    ['disableCoins', {}, 'Coin deliveries Off · Unchanged'],
    ['enableCoins', { waitingCoins: 1 }, 'restores the cancelled orders (1)'],
    ['enableCoins', { waitingCoins: 2 }, 'Reduce the coin stock to at most 0'],
    ['enableCoins', { editableDelivery: false }, en.posts.locked],
    ['enableCoins', { incomingCoins: 1, editableDelivery: false }, en.posts.lockDelivery],
    ['enableArmor', { editableArmorDelivery: false }, en.posts.locked],
    ['enableArmor', { incomingArmor: 1, editableArmorDelivery: false }, en.posts.lockArmor],
    ['clearArmor', { minimumArmor: 1 }, 'Minimum 1'],
    ['clearCoins', { minimumCoins: 1 }, 'Minimum 1'],
    ['fillCoins', { editableCoins: false }, en.posts.locked],
    ['fillArmor', { editableArmor: false }, en.posts.locked],
    ['generals', { armoredRanks: [1, 0, 0, 0, 0] }, en.postBatch.protected],
    ['privates', { armoredRanks: [1, 0, 0, 0, 0], rankLimits: [1, 2, 3, 3, 3] }, batch.en.quota],
    ['oneDefender', { armoredRanks: [1, 1, 0, 0, 0] }, en.postBatch.protected],
    ['addSoldier', { rankLimits: [2, 2, 2, 2, 0] }, batch.en.quota],
    ['fillRanks', { editableCount: false, reserved: 1 }, en.posts.lockReserved],
    ['privates', { editableRanks: false, present: 0 }, en.posts.lockEmpty],
    ['generals', { editableRanks: false }, en.posts.locked],
    ['generals', {}, 'Generals 0 → 2'],
    ['privates', {}, 'Privates 1 → 2'],
  ] as const)('explains %s for %j', (action, changes, message) => {
    expect(describeAction(action, changes)).toContain(message);
  });

  it.each(languages)('provides complete batch feedback in %s', (language) => {
    expect(Object.keys(batch[language]).sort()).toEqual(Object.keys(batch.en).sort());
    for (const label of Object.values(batch[language])) expect(label.trim()).not.toBe('');
  });
});
