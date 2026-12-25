import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Lógica pura: basta con Node, sin simular un navegador.
    environment: 'node',
    // tests/unit: pruebas que leen ficheros (necesitan los tipos de Node, que src/ no tiene).
    // Pink Trombone importa sin extensión: Node no lo entiende y Vite sí.
    server: { deps: { inline: ['pink-trombone-mod'] } },
    include: ['src/**/*.test.ts', 'tests/unit/**/*.test.ts'],
  },
});
