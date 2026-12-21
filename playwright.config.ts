import { defineConfig, devices } from '@playwright/test';

// Cada worktree que ejecute los tests a la vez que otro necesita su propio puerto (E2E_PORT).
const port = Number(process.env.E2E_PORT ?? 5199);
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  use: { baseURL },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run dev -- --port ${port} --strictPort`,
    url: baseURL,
    // Reutilizar un servidor ajeno podría probar el código de otra rama sin avisar.
    reuseExistingServer: false,
  },
});
