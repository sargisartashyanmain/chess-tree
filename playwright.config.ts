import { defineConfig, devices } from '@playwright/test'

/** Проверяем собранный сайт в настоящем браузере: сначала npm run build, потом npm run e2e. */
export default defineConfig({
  testDir: 'e2e',
  // Проверки не зависят друг от друга, поэтому идут одновременно.
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  retries: process.env.CI ? 1 : 0,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  // На своём компьютере берём установленный Chrome, на GitHub — браузер Playwright.
  use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:5197', locale: 'ru-RU', serviceWorkers: 'block', ...(process.env.CI ? {} : { channel: 'chrome' }) },
  webServer: { command: 'npx vite preview --port 5197 --strictPort', url: 'http://localhost:5197', reuseExistingServer: false },
})
