import { defineConfig, devices } from '@playwright/test';

const localChrome = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
const chrome = localChrome ? { launchOptions: { executablePath: localChrome } } : {};
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Keep the CI console reporter and write a separate report for the Actions summary.
  ...(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE ? { reporter: [['dot'], ['json']] } : {}),
  retries: 0,
  // Keep a single browser worker on Windows. A worker that cannot start
  // should not trigger a cascade of replacement processes under memory pressure.
  workers: process.platform === 'win32' ? 1 : 2,
  maxFailures: process.platform === 'win32' ? 1 : 0,
  use: {
    baseURL: 'http://127.0.0.1:4173/',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173/',
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], ...chrome } },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
    { name: 'android', use: { ...devices['Pixel 7'], ...chrome } },
    { name: 'ios', use: devices['iPhone 13'] },
  ],
});
