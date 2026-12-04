import { defineConfig } from '@playwright/test';

/**
 * E2E-Tests laufen gegen einen bereits gestarteten Server (Standard http://localhost:3000):
 *   Entwicklung: npm run dev        Produktion: npm run build && npm run start
 * Aufruf: npx playwright test
 */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});
