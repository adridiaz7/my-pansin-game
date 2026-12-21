import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Lógica pura: basta con Node, sin simular un navegador.
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
