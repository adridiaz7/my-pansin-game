import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Lógica pura: basta con Node, sin simular un navegador.
    environment: 'node',
    // tests/unit: pruebas que leen ficheros (necesitan los tipos de Node, que src/ no tiene).
    include: ['src/**/*.test.ts', 'tests/unit/**/*.test.ts'],
  },
});
