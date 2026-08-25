import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    // Customers arrive from WhatsApp links and a QR sticker in the shop, so
    // mobile is the primary surface, not an afterthought -- see the
    // horizontal-overflow regression test in mobile-viewport.spec.ts.
    { name: 'mobile-chromium', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000/ar',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
