/** @jest-environment jsdom */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, jest } from '@jest/globals';
import { within } from '@testing-library/preact';
import { render } from 'preact';
import { en } from '../../../src/i18n/en';

it('mounts the English editor inside the application shell shipped to Vite', async () => {
  // The built styles are exercised in Playwright. Here only their paths must resolve.
  for (const sheet of [
    'styles/base',
    'styles/landing',
    'map/map',
    'styles/editor',
    'styles/army',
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
