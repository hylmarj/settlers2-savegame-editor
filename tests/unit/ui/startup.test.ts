/** @jest-environment jsdom */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, jest } from '@jest/globals';
import { within } from '@testing-library/preact';
import { h, render } from 'preact';
import { App } from '../../../src/ui/App';
import { drop, pickedFile } from '../files/browserFixtures';
import { en } from '../../../src/i18n/en';

it('mounts the English editor inside the application shell shipped to Vite', async () => {
  // The built styles are exercised in Playwright. Here only their paths must resolve.
  for (const sheet of [
    'styles/base',
    'styles/landing',
    'map/map',
    'styles/editor',
    'styles/army',
    'styles/posts',
    'styles/roster',
    'styles/batch',
    'styles/finder',
  ]) {
    jest.doMock('../../../src/' + sheet + '.css', () => ({}));
  }
  const html = readFileSync(join(__dirname, '../../../index.html'), 'utf8');
  const shell = new DOMParser().parseFromString(html, 'text/html');
  expect(shell.querySelector('script[type="module"]')?.getAttribute('src')).toBe('/src/main.tsx');
  document.body.replaceChildren(...shell.body.children);
  const target = document.getElementById('app')!;
  try {
    await import('../../../src/main');
    expect(within(target).getByRole('button', { name: en.example })).toBeDefined();
    expect(document.title).toBe(shell.title);
  } finally {
    render(null, target);
  }
});

/**
 * Dispatch a cancelable file event without flushing any pending effects.
 * @param type - Browser event delivered while the user is dragging files.
 * @returns True when the editor claimed the event before browser navigation.
 */
function sendFiles(type: 'dragover' | 'drop'): boolean {
  const files = ['TRANS901.DAT', 'MAILS900.DAT', 'TRANS900.DAT'].map(pickedFile);
  const dataTransfer = Object.assign(drop([], files), { types: ['Files'] });
  const event = Object.assign(new Event(type, { cancelable: true }), { dataTransfer });
  document.dispatchEvent(event);
  return event.defaultPrevented;
}

it.each(['dragover', 'drop'] as const)(
  'handles %s immediately after mounting and releases the listener on unmount',
  async (type) => {
    // Testing Library wraps render in act(), which flushes deferred effects.
    // Send the event in the same turn as a production render, before any await.
    const target = document.createElement('div');
    document.body.append(target);
    try {
      render(h(App, {}), target);
      expect(sendFiles(type)).toBe(true);
      const view = within(target);
      if (type === 'dragover') {
        await view.findByText(en.dragActive);
      } else {
        await view.findByTestId('slot-TRANS901.DAT');
        expect(view.getByTestId('slot-TRANS900.DAT')).toBeDefined();
        expect(view.queryByTestId('slot-MAILS900.DAT')).toBeNull();
      }
    } finally {
      render(null, target);
      target.remove();
    }
    expect(sendFiles(type)).toBe(false);
  },
);
