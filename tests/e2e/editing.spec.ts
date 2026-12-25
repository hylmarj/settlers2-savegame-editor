import { expect } from '@playwright/test';
import { en } from '../../src/i18n/en';
import { cs } from '../../src/i18n/cs';
import { goods, ranks } from '../../src/model/items';
import { it } from './support/scenarios';
import { editedSave } from './support/inputFiles';

it.describe('Storage and army', () => {
  it('remembers the last selected building separately for each player', async ({ loaded }) => {
    const player = loaded.control('player');
    const building = loaded.control('building');
    await building.selectOption('3');
    await player.selectOption('1');
    await expect(building).toHaveValue('1');
    await building.selectOption('5');
    for (const [owner, id, boards] of [
      ['0', '3', '17'],
      ['1', '5', '8'],
    ] as const) {
      await player.selectOption(owner);
      await expect(building).toHaveValue(id);
      await expect(loaded.control(`row-${id}`)).toHaveAttribute('aria-pressed', 'true');
      await loaded.expectRowInDirectory(Number(id));
      await expect(loaded.quantity('boards')).toHaveValue(boards);
    }
  });

  it('counts all ranks and warns only above one thousand soldiers', async ({ loaded }) => {
    const total = loaded.control('army-total');
    const warning = loaded.control('large');
    await expect(total).toContainText('22');
    await expect(total).not.toContainText('→');
    await loaded.enter('generals', 978);
    await expect(total).toContainText(/\b22\s*→\s*1[,\s]?000\b/);
    await expect(warning).toBeHidden();
    await loaded.enter('privates', 23);
    await expect(total).toContainText(/\b22\s*→\s*1[,\s]?001\b/);
    await expect(warning).toContainText(en.large);
    await loaded.language('cs');
    await expect(warning).toContainText(cs.large);
    await loaded.control('undo').click();
    await expect(warning).toBeHidden();
    await loaded.enter('generals', '');
    await expect(total).toContainText(cs.fix);
    await loaded.language('en');
    await expect(total).toContainText(en.fix);
    await loaded.control('reset').click();
    await expect(total).toContainText('22');
    await expect(total).not.toContainText('→');
  });

  it('exports a warehouse and enemy harbor together without changing any other bytes @smoke', async ({
    loaded,
  }) => {
    await loaded.selectMarker(3);
    await expect(loaded.quantity('boards')).toHaveValue('17');
    await loaded.enter('boards', 1122);

    await loaded.control('player').selectOption('1');
    await loaded.control('building').selectOption('5');
    await expect(loaded.quantity('generals')).toHaveValue('4');
    await loaded.enter('generals', 555);
    await expect(loaded.control('opponent')).toBeVisible();
    await expect(loaded.control('save')).toBeDisabled();

    const expected = editedSave([3, 'boards', 1122], [5, 'generals', 555]);
    const output = await loaded.download(expected);
    await loaded.load('TRANS901.DAT', output);
    await expect(loaded.control('filename')).toContainText('TRANS901.DAT');
    await expect(loaded.control('agree')).not.toBeChecked();
    await expect(loaded.quantity('boards')).toHaveValue('22');
    await loaded.selectMarker(5);
    await expect(loaded.quantity('generals')).toHaveValue('555');
    await loaded.selectMarker(3);
    await expect(loaded.quantity('boards')).toHaveValue('1122');
  });

  it('restores only the current inventory and undoes gestures across owners', async ({
    loaded,
  }) => {
    await loaded.enter('boards', 800);
    await loaded.selectMarker(1);
    await loaded.enter('generals', 99);
    await loaded.control('reset').click();
    await expect(loaded.quantity('generals')).toHaveValue('2');
    await expect(loaded.control('opponent')).toBeHidden();

    await loaded.selectMarker(0);
    await expect(loaded.quantity('boards')).toHaveValue('800');
    await loaded.control('undo').click();
    await expect(loaded.control('player')).toHaveValue('1');
    await expect(loaded.quantity('generals')).toHaveValue('99');
    await loaded.control('undo').click();
    await expect(loaded.quantity('generals')).toHaveValue('2');
    await loaded.control('undo').click();
    await expect(loaded.quantity('boards')).toHaveValue('22');
    await expect(loaded.control('undo')).toBeDisabled();
  });

  it('groups keyboard input as one undoable edit and activates a row with Enter', async ({
    loaded,
  }) => {
    await loaded.control('row-4').press('Enter');
    const field = loaded.quantity('logs');
    await expect(field).toHaveValue('0');
    await loaded.typeQuantity('logs', 1234);
    await field.press('Tab');
    await expect(field).toHaveValue('1234');
    await loaded.control('undo').click();
    await expect(field).toHaveValue('0');
    await expect(loaded.control('undo')).toBeDisabled();
  });

  it('collapses large inactive groups and reveals an invalid edit in another building', async ({
    loaded,
  }) => {
    await loaded.batch('all', 'set', 222);
    await loaded.selectMarker(3);
    await loaded.batch('all', 'set', 333);
    await loaded.expectScope(62, 2, 1);
    await expect(loaded.control('edits-0')).toHaveAttribute('aria-expanded', 'false');
    const warehouse = loaded.control('edits-3');
    await expect(warehouse).toHaveAttribute('aria-expanded', 'true');
    await loaded.enter('logs', '');
    await loaded.selectMarker(0);
    await expect(warehouse).toHaveAttribute('aria-expanded', 'true');
    await warehouse.click();
    await expect(warehouse).toHaveAttribute('aria-expanded', 'false');
    await expect(warehouse).toContainText('Fix');
    await warehouse.click();
    await loaded
      .control('changes')
      .getByRole('button', { name: /Logs.*Fix/ })
      .click();
    await expect(loaded.control('building')).toHaveValue('3');
    await expect(loaded.quantity('logs')).toBeFocused();
    await loaded.enter('logs', 333);
    await expect(loaded.control('invalid')).toBeHidden();
  });

  it('blocks export while another building still has an invalid value @smoke', async ({
    loaded,
  }) => {
    await loaded.enter('logs', 440);
    await loaded.control('agree').check();
    await expect(loaded.control('save')).toBeEnabled();
    await loaded.selectMarker(3);
    await loaded.enter('generals', 10000);
    await expect(loaded.quantity('generals')).toHaveAttribute('aria-invalid', 'true');
    await loaded.selectMarker(0);
    await expect(loaded.control('invalid')).toBeVisible();
    await expect(loaded.control('save')).toBeDisabled();
    await loaded.selectMarker(3);
    await loaded.enter('generals', 9999);
    await expect(loaded.control('invalid')).toBeHidden();
    await expect(loaded.control('save')).toBeEnabled();
  });

  it('keeps bulk goods separate from ranks and rejects an overflowing batch atomically', async ({
    loaded,
  }) => {
    await loaded.batch('army', 'add', 10);
    for (const rank of ranks) {
      await expect(loaded.quantity(rank)).toHaveValue(rank === 'privates' ? '32' : '10');
    }
    await loaded.batch('all', 'set', 30000);
    for (const good of goods) await expect(loaded.quantity(good)).toHaveValue('30000');
    await expect(loaded.quantity('generals')).toHaveValue('10');
    await expect(loaded.quantity('helpers')).toHaveValue('31');
    await expect(loaded.quantity('packDonkeys')).toHaveValue('8');

    await loaded.enter('generals', 9999);
    await loaded.batch('army', 'add', 1);
    await expect(loaded.control('bulk-error')).toBeVisible();
    await expect(loaded.quantity('privates')).toHaveValue('32');
    await expect(loaded.quantity('generals')).toHaveValue('9999');
    await loaded.selectMarker(1);
    await expect(loaded.quantity('boards')).toHaveValue('48');
    await expect(loaded.quantity('generals')).toHaveValue('2');
  });
});
