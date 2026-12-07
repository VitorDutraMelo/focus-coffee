// Responsive / visual regression audit (V1.2.2). Runs against the production build (vite preview).
import { defineConfig } from '@playwright/test';

// Chromium stands for the Android WebView and Chrome; WebKit for Safari and the iOS home-screen app.

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'e2e-output/results',
  timeout: 10 * 60_000,
  fullyParallel: true,
  workers: 4,
  reporter: [['list'], ['json', { outputFile: 'e2e-output/report.json' }]],
  use: {
    baseURL: 'http://localhost:4173/',
    serviceWorkers: 'block',
    trace: 'off',
    actionTimeout: 20_000,
    ...(process.env.PW_CHROMIUM ? { launchOptions: { executablePath: process.env.PW_CHROMIUM } } : {}),
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
