// The browser tests of every push. Those of once a week are in playwright.weekly.config.mjs.
import { defineConfig, devices } from '@playwright/test';

/** `webgl`: draw in 3D. There is no graphics chip here, so it slows everything down; only toys.test.mjs is about it. */
export const chrome = (webgl = false) => ({
  args: [
    ...(webgl ? [] : ['--disable-3d-apis']),
    '--use-fake-device-for-media-stream',
    '--use-fake-ui-for-media-stream',
    '--font-render-hinting=none',
  ],
  executablePath: process.env.CHROME_PATH, // a browser that is already here; without it, the one Playwright installs
});
/** They measure time or draw in 3D: each needs the whole computer. */
const ALONE = /(speed|toys|lighthouse)\.test/;

export default defineConfig({
  testDir: 'tests/browser',
  testMatch: '*.test.mjs',
  outputDir: '.preview/tests',
  snapshotPathTemplate: 'tests/looks/{arg}{ext}',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: '100%',
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 8000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: '.preview/report' }]],
  globalSetup: './tests/browser/coverage.mjs',
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort --bypass-lock',
    port: 4173,
    reuseExistingServer: !process.env.CI,
  },
  use: {
    ...devices['Pixel 5'],
    baseURL: 'http://localhost:4173/',
    serviceWorkers: 'block',
    actionTimeout: 8000,
    screenshot: 'only-on-failure',
    launchOptions: chrome(),
  },
  projects: [
    { name: 'site', testIgnore: ALONE },
    { name: 'alone', testMatch: ALONE, dependencies: ['site'], workers: 1, use: { launchOptions: chrome(true) } },
  ],
});
