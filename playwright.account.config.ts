import { defineConfig, devices } from '@playwright/test'

/** Аккаунты проверяем на локальном эмуляторе Firebase, настоящая база не участвует. Нужна Java: npm run e2e:account. */
export default defineConfig({
  testDir: 'e2e-account',
  fullyParallel: true,
  workers: 4,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: 'list',
  use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:5198', locale: 'ru-RU', serviceWorkers: 'block', channel: 'chrome' },
  webServer: { command: 'npx vite build --outDir node_modules/.account --emptyOutDir && npx vite preview --outDir node_modules/.account --port 5198 --strictPort', url: 'http://localhost:5198', env: { VITE_EMULATOR: '1' }, reuseExistingServer: false },
})
