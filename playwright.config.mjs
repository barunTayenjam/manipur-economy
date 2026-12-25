import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

// Local convenience: default to the repo-local browser cache (.pw-browsers/)
// when present and PLAYWRIGHT_BROWSERS_PATH is unset. CI installs its own
// browsers and sets nothing — there the guard is a no-op.
if (!process.env.PLAYWRIGHT_BROWSERS_PATH && existsSync('.pw-browsers')) {
  process.env.PLAYWRIGHT_BROWSERS_PATH = join(process.cwd(), '.pw-browsers');
}

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  // Traces on failure only in CI — local artifact races caused false ENOENT.
  trace: process.env.CI ? 'retain-on-failure' : 'off',
  use: {
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:4173',
    headless: true,
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium' },
    },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'python3 -m http.server 4173 --bind 127.0.0.1',
        url: 'http://127.0.0.1:4173',
        reuseExistingServer: false,
        timeout: 20_000,
        stdout: 'ignore',
        stderr: 'pipe',
      },
});
