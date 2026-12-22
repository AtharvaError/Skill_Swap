import { defineConfig, devices } from '@playwright/test';

const CI = Boolean(process.env.CI);

// Locally, start the API (3001) and web app (3000) first, then run
// `npx playwright test` in apps/web. CI builds and starts both itself.
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  retries: CI ? 1 : 0,
  workers: 1,
  reporter: CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:3000',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      // Locally, use the installed Chrome instead of downloading a browser.
      use: { ...devices['Desktop Chrome'], channel: CI ? undefined : 'chrome' },
    },
  ],
  webServer: CI
    ? [
        {
          command: 'npm run start:prod --workspace=apps/api',
          url: 'http://localhost:3001/health',
          cwd: '../..',
          // Plain localhost cookies, no reminder timer, emails only logged.
          env: { NODE_ENV: 'test', PORT: '3001' },
          stdout: 'pipe',
          timeout: 120_000,
        },
        {
          // next start reads PORT too, so pin it away from the API's.
          command: 'npm run start --workspace=apps/web -- -p 3000',
          stdout: 'pipe',
          url: 'http://localhost:3000',
          cwd: '../..',
          timeout: 120_000,
        },
      ]
    : undefined,
});
