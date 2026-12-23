import { describe, expect, it } from '@jest/globals';
import { BuildingIndex } from '../../../src/app/BuildingIndex';
import { demoWorld } from '../../../src/app/Demo';
import { EditorDocument } from '../../../src/app/EditorDocument';
import { openSave } from '../../../src/core/openSave';
import { cs } from '../../../src/i18n/cs';
import { en } from '../../../src/i18n/en';
import { ownerNotice } from '../../../src/ui/ownerNotice';
import { rttrFixture } from '../../fixtures/rttr';

/** Decode the complete lobby and storage registers without mounting the view.
 * @param options - Fixture version and slot order to serialize.
 * @returns An unmodified document with the initial selection used by the editor.
 */
function island(options: Parameters<typeof rttrFixture>[0]) {
  const { bytes } = rttrFixture({ packed: false, ...options });
  return EditorDocument.fromGame(openSave(bytes), 'Island.sav');
}

describe('Player notices', () => {
  it('preserves the first-slot convention in Gold without requiring a lobby', () => {
    const doc = { edition: 'gold', index: new BuildingIndex(demoWorld()) } as const;
    expect(ownerNotice(doc, new Set([0]), en)).toBeUndefined();
    expect(ownerNotice(doc, new Set([0, 1]), en)).toEqual({ id: 'opponent', text: en.opposing });
  });

  it.each([9, 14, 15] as const)('flags only Kai when Ada is the sole human in v%i', (version) => {
    const doc = island({ version, players: ['computer', 'human'] });
    expect(Object.isFrozen(doc.index.world.controllers)).toBe(true);
    expect(doc.index.world.controllers).toEqual(['computer', 'human', null]);
    expect(doc.selected.owner).toBe(1);
    expect(ownerNotice(doc, new Set([doc.selected.owner]), en)).toBeUndefined();
    for (const owners of [[0], [0, 1]]) {
      expect(ownerNotice(doc, new Set(owners), en)).toEqual({
        id: 'opponent',
        text: en.computerEdits.replace('{players}', 'Player 1 · Kai'),
      });
    }
  });

  it.each(['free', 'locked'] as const)('keeps the original numbers across a %s seat', (seat) => {
    const doc = island({ players: ['human', seat, 'computer'] });
    expect(doc.index.owners).toEqual([0, 2]);
    expect(doc.index.world.controllers).toEqual(['human', null, 'computer']);
    expect(ownerNotice(doc, new Set([0]), cs)).toBeUndefined();
    expect(ownerNotice(doc, new Set([2]), cs)?.text).toBe(
      cs.computerEdits.replace('{players}', 'Hráč 3 · Ada'),
    );
  });

  it.each(['human', 'computer'] as const)('lists affected owners in an all-%s lobby', (role) => {
    const doc = island({ players: [role, role] });
    expect(ownerNotice(doc, new Set(), cs)).toBeUndefined();
    expect(ownerNotice(doc, new Set([1]), cs)).toEqual({
      id: 'review-players',
      text: cs.reviewPlayers.replace('{players}', 'Hráč 2 · Ada'),
    });
    // ICU versions differ on the non-breaking space after the Czech conjunction.
    expect(ownerNotice(doc, new Set([0, 1]), cs)?.text.replace(/\s+/gu, ' ')).toBe(
      cs.reviewPlayers.replace('{players}', 'Hráč 1 · Kai a Hráč 2 · Ada'),
    );
  });

  it('warns about the initial selection when the sole human has lost all storage', () => {
    const doc = island({ players: ['computer', 'computer', 'human'] });
    expect(doc.selected.owner).toBe(0);
    expect(ownerNotice(doc, new Set([doc.selected.owner]), en)).toEqual({
      id: 'opponent',
      text: en.computerEdits.replace('{players}', 'Player 1 · Kai'),
    });
  });

  it('counts a second human even when that player owns no warehouse or headquarters', () => {
    const doc = island({ players: ['human', 'computer', 'human'] });
    expect(doc.index.owners).toEqual([0, 1]);
    expect(doc.index.world.names).toEqual(['Kai', 'Ada', 'Bo']);
    expect(ownerNotice(doc, new Set([1]), en)?.text).toBe(
      en.reviewPlayers.replace('{players}', 'Player 2 · Ada'),
    );
  });

  it('keeps literal names and numbered blank slots when controller metadata is missing', () => {
    const index = new BuildingIndex({ ...demoWorld(), names: ['  ', 'Kai $&'] });
    const doc = { edition: 'rttr', index } as const;
    expect(ownerNotice(doc, new Set([0, 1]), en)).toEqual({
      id: 'review-players',
      text: en.reviewPlayers.replace('{players}', () => 'Player 1 and Player 2 · Kai $&'),
    });
  });

  it('stays neutral if an edited owner has no corresponding controller', () => {
    const index = new BuildingIndex({ ...demoWorld(), names: ['Kai'], controllers: ['human'] });
    expect(ownerNotice({ edition: 'rttr', index }, new Set([1]), en)?.text).toBe(
      en.reviewPlayers.replace('{players}', 'Player 2'),
    );
  });

  it('rejects mismatched lobby and snapshot states before presenting any warning', () => {
    const { bytes } = rttrFixture({
      packed: false,
      mutate: (raw) => {
        // The last slot is locked in the lobby. Both codes are valid but must match.
        raw[raw.length - 1] = 0;
      },
    });
    expect(() => openSave(bytes)).toThrow('inconsistent');
  });
});
