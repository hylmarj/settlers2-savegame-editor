/** @jest-environment jsdom */
import { describe, expect, it } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/preact';
import { TextDecoder } from 'node:util';
import { EditorDocument } from '../../../src/app/EditorDocument';
import { demoWorld } from '../../../src/app/Demo';
import { Workspace } from '../../../src/ui/Workspace';
import { en } from '../../../src/i18n/en';
import { choose, click, control } from './fixture';
import { openPosts } from './openPosts';
import { militaryFixture } from '../../fixtures/rttrMilitary';
import type { Control } from '../../e2e/support/Control';
import type { PostOperation } from '../../../src/domain/PostOperation';

Object.defineProperty(globalThis, 'TextDecoder', { value: TextDecoder, configurable: true });

/** Change a native select through the same event as an actual user.
 * @param id - Stable control in the current view.
 * @param value - Option value, independent of language.
 * @returns Nothing. A successful selection must survive the render.
 */
function select(id: Control, value: string) {
  const input = control(id) as HTMLSelectElement;
  fireEvent.change(input, { target: { value } });
  expect(input.value).toBe(value);
}

/** Open the disclosure and select a command without confirming it.
 * @param operation - Typed military action.
 * @param owner - Required unless the map already filters by player.
 * @returns Current live preview before any change to the session.
 */
function preview(operation: PostOperation, owner?: string) {
  click('post-batch');
  if (owner) select('batch-owner', owner);
  select('batch-action', operation);
  return control('batch-preview');
}

describe('Military batch confirmation', () => {
  it('starts without an owner and discards a multi-player choice when the map owner changes', async () => {
    await openPosts('gold');
    click('post-batch');
    select('batch-action', 'disableCoins');
    expect(screen.queryByTestId('batch-apply')).toBeNull();
    expect(control('batch-action').querySelector('[value="fillArmor"]')).toBeNull();
    select('batch-owner', 'all');
    expect(control('batch-preview').textContent).toContain(en.postBatch.everyone);
    expect(control('batch-preview').textContent).toContain(en.posts.gold);
    expect(control('batch-selected').textContent).toBe('4');
    select('post-owner', '0');
    expect(screen.queryByTestId('batch-preview')).toBeNull();
    preview('fillCoins');
    expect((control('batch-owner') as HTMLSelectElement).disabled).toBe(true);
    expect(control('batch-changed').textContent).toBe('2');
    expect(control('batch-unchanged').textContent).toBe('1');
    expect(control('batch-units').textContent).toBe('5');
    click('batch-apply');
    expect(control('post-batch').getAttribute('aria-expanded')).toBe('false');
    expect(screen.getAllByTestId(/^review-post-/)).toHaveLength(2);
    click('undo');
    expect(screen.queryAllByTestId(/^review-post-/)).toHaveLength(0);
  });

  it('updates the live rank preview without changing soldiers until confirmation', async () => {
    await openPosts('rttr');
    preview('fillRanks', '1');
    expect(control('batch-preview').textContent).toContain('Generals');
    select('batch-rank', '2');
    expect(control('batch-preview').textContent).toContain('Sergeants');
    expect(control('batch-units').textContent).toBe('13');
    select('post-type', 'watchtower');
    expect(control('batch-units').textContent).toBe('5');
    expect(screen.queryAllByTestId(/^review-post-/)).toHaveLength(0);
    choose('language', 'cs');
    expect(control('batch-preview').textContent).toContain('Seržanti');
    click('batch-apply');
    expect(screen.getAllByTestId(/^review-post-/)).toHaveLength(1);
    click('post-23');
    expect(control('post-total').textContent).toBe('6 / 6');
  });

  it('counts spare armor separately from equipped residents and protects the equipped rank', async () => {
    const { raw, offsets, encode } = militaryFixture();
    raw[offsets[0]! + 56] = 1;
    await openPosts('rttr', encode(raw));
    expect(control('armor-equipped').textContent).toBe('1 / 1');
    expect(screen.getByTestId('equipped-0').textContent).toContain('Privates');
    expect(screen.queryByTestId('post-rank-0')).toBeNull();
    select('post-armor', '1');
    expect(control('armor-total').textContent).toBe('1 / 1');
    click('post-armor-delivery');
    expect(control('changes').textContent).toContain('Off → On');
    expect(control('changes').textContent).toContain('0 → 1');
    preview('generals', '0');
    expect(control('batch-restricted').textContent).toBe('1');
    select('batch-action', 'fillArmor');
    expect(control('batch-units').textContent).toBe('2');
    click('batch-apply');
    expect(screen.getAllByTestId(/^review-post-/)).toHaveLength(2);
    click('undo');
    click('post-21');
    expect(control('armor-total').textContent).toBe('1 / 1');
    expect(screen.getAllByTestId(/^review-post-/)).toHaveLength(1);
  });

  it('shows the inverse delivery change and disables a redundant command', async () => {
    const { raw, offsets, encode } = militaryFixture();
    raw[offsets[0]! + 76] = 1;
    await openPosts('rttr', encode(raw));
    click('post-armor-delivery');
    expect(control('changes').textContent).toContain('On → Off');
    preview('disableArmor', 'all');
    expect((control('batch-apply') as HTMLButtonElement).disabled).toBe(true);
  });

  it('keeps damaged posts visible without offering writable armor or assuming free places', () => {
    const original = demoWorld();
    const post = {
      ...original.military![0]!,
      reserved: null,
      armor: 1,
      armorCapacity: 1,
      incomingArmor: 0,
      armoredRanks: [0, 0, 0, 0, 0],
      editableRanks: false,
      editableCount: false,
      editableArmor: false,
      editableArmorDelivery: false,
      acceptsArmor: false,
    };
    const world = { ...original, military: [post] };
    const doc = EditorDocument.fromGame(
      { edition: 'rttr', world, export: () => new Uint8Array() },
      'Protected.sav',
    );
    render(<Workspace doc={doc} controls={null} />);
    click('mode-military');
    expect(control('armor-total').textContent).toBe('1 / 1');
    expect(screen.queryByTestId('post-armor')).toBeNull();
    expect(preview('fillArmor', 'all').textContent).toContain(en.posts.unknown);
    expect(control('batch-restricted').textContent).toBe('1');
  });
});
