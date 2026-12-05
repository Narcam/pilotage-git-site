import { defineConfig, devices } from '@playwright/test';

/**
 * E2E contre http://localhost:5174/?fixture=1.
 * Par défaut : serveur de dev. `E2E_TARGET=preview` : build de production (CSP stricte
 * d'index.html) servi par `vite preview` avec `--base=/` (npm run build:e2e au préalable).
 */
const usePreview = process.env.E2E_TARGET === 'preview';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:5174',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: usePreview ? 'npm run preview:e2e' : 'npm run dev',
    url: 'http://localhost:5174',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
