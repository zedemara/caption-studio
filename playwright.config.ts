import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  retries: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5200',
    headless: true,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  // Start both dev servers before tests run
  webServer: [
    {
      command: 'npm run dev:server',
      port: 4000,
      reuseExistingServer: true,
      timeout: 30_000,
    },
    {
      command: 'npm run dev:client',
      port: 5200,
      reuseExistingServer: true,
      timeout: 30_000,
    },
  ],
});
