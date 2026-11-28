import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end tests against the real production build (`vite build` + `vite preview`).
 * Locally they use the installed Microsoft Edge (no browser download);
 * CI uses Playwright's Chromium. Set PW_CHANNEL=chrome to use Chrome instead.
 */
const channel = process.env.CI ? undefined : (process.env.PW_CHANNEL ?? 'msedge')

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'retain-on-failure',
    serviceWorkers: 'block', // keep each test independent of the offline cache
  },
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'], channel, viewport: { width: 360, height: 780 } } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel, viewport: { width: 1366, height: 860 } } },
  ],
})
