import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://127.0.0.1:4398', trace: 'retain-on-failure' },
  projects: [
    { name: 'chrome', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'safari', use: devices['Desktop Safari'] },
    { name: 'iphone', use: devices['iPhone 15'], testMatch: /(site|ux)\.spec\.ts/  },
  ],
  webServer: { command: 'npm run build && node tests/serve.mjs', url: 'http://127.0.0.1:4398/robots.txt', timeout: 180_000, reuseExistingServer: !process.env.CI },
});
