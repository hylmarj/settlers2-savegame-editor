import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

// Avoid launching even one worker if the offline artifact is unavailable.
if (!existsSync(resolve('dist/Settlers-II-Gold-editor.html'))) {
  throw new Error('Missing offline editor. Run npm run build before npm run test:webkit.');
}

// Use the standalone file directly. No preview server or parallel browser
// is needed. The standard suite still tests the same cases over HTTP.
export default defineConfig({
  testDir: '.',
  testMatch: '**/copies.spec.ts',
  outputDir: resolve('playwright-report/webkit'),
  forbidOnly: true,
  workers: 1,
  maxFailures: 0,
  retries: 0,
  reporter: [
    ['list'],
    ['../../scripts/playwright-local.mjs', { fileName: 'webkit-summary.txt' }],
    ...(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE ? [['json'] as const] : []),
  ],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'webkit', use: devices['Desktop Safari'] }],
});
