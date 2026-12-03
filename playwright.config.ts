import { defineConfig, devices } from '@playwright/test';

// SLOWMO=500 slows every browser action by 500 ms and records a full-HD video of every test
// (`npm run test:video`). Normal runs stay fast and keep video only for failed tests.
const slowMo = Number(process.env.SLOWMO ?? 0);
const recordAll = slowMo > 0;
const viewport = { width: 1920, height: 1080 };

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: recordAll ? 300_000 : 90_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'https://www.ag-grid.com',
    viewport,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // 'retain-on-failure' records EVERY test and deletes the video if it passes, so normal runs keep
    // Playwright's small default size (800x450): full-HD encoding in many parallel browsers makes tests time out.
    // Only the slow-motion recording run uses full HD (readable grid) — with 2 workers, see scripts/record-videos.mjs.
    video: recordAll ? { mode: 'on', size: viewport } : 'retain-on-failure',
    launchOptions: { slowMo },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport } }],
});
