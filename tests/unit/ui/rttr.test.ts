/** @jest-environment jsdom */
import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/preact';
import { TextDecoder } from 'node:util';
import { rttrFixture } from '../../fixtures/rttr';
import { choose, click, control, enter, mount, pick, quantity } from './fixture';
import { rttrVocabulary } from '../../fixtures/rttrVocabulary';
import { openSave } from '../../../src/core/openSave';

// jsdom supplies DOM controls but lacks the browser's UTF-8 decoder.
Object.defineProperty(globalThis, 'TextDecoder', { value: TextDecoder, configurable: true });

it('preserves transit reservations through edits, validation, translation and download', async () => {
  const { read, download } = mount();
  read.mockResolvedValueOnce(rttrFixture({ packed: false }).bytes);
  pick('file', 'Island.sav');
  expect((await screen.findByTestId('edition')).textContent).toBe('Return to the Roots');
  expect(control('export-name').textContent).toBe('Island-edited.sav');
  expect(control('player').textContent).toContain('Kai');
  choose('building', '3');
  expect(quantity('wine').value).toBe('0');
  enter('boards', 1);
  expect(quantity('boards').getAttribute('aria-invalid')).toBe('true');
  expect(control('first-invalid')).toBeDefined();
  enter('boards', 120);
  expect(document.getElementById('original-boards')?.textContent).toContain('Available 118');
  choose('language', 'fr');
  enter('builders', 42);
  expect(quantity('builders').getAttribute('aria-label')).toBe(rttrVocabulary.builders.labels.fr);
  click('agree');
  click('save');
  const [file, name] = download.mock.calls[0]!;
  expect(name).toBe('Island-edited.sav');
  expect(openSave(file).world.buildings[2]!.stock).toMatchObject({ boards: 120, builders: 42 });
});
