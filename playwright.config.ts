import { defineConfig, devices } from '@playwright/test';

// Cada worktree que ejecute los tests a la vez que otro necesita su propio puerto (E2E_PORT).
const port = Number(process.env.E2E_PORT ?? 5199);
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  use: {
    baseURL,
    // Sin ventana, Chromium dibuja por CPU: el lienzo de 1920×1080 va a tirones y los tests agotan su tiempo.
    // En Windows se usa la tarjeta gráfica.
    launchOptions: {
      args: process.platform === 'win32' ? ['--use-angle=d3d11', '--ignore-gpu-blocklist'] : [],
    },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // `--bypass-lock`: si no, Vite no arranca con otro servidor encendido en esta carpeta (`npm run dev`).
    command: `npm run dev -- --port ${port} --strictPort --bypass-lock`,
    url: baseURL,
    // Reutilizar un servidor ajeno podría probar el código de otra rama sin avisar.
    reuseExistingServer: false,
  },
});
