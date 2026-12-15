import { defineConfig } from '@playwright/test';
import { app } from './tests/local';

export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  use: { baseURL: app, browserName: 'chromium', timezoneId: 'UTC' },
});
