import { defineConfig, devices } from '@playwright/test';

const localChrome = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
const chrome = localChrome ? { launchOptions: { executablePath: localChrome } } : {};
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  // The dense map exercises 200 SVG controls per page. Use the same concurrency
  // locally and on the hosted runner so parallel WebKit instances have headroom.
  workers: 2,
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
