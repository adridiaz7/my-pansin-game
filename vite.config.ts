import { mkdirSync, writeFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/** Con barras normales, también en Windows: es lo que entienden los patrones de Vite. */
const root = import.meta.dirname.replaceAll('\\', '/');

/**
 * Solo en desarrollo: guarda en `registros/` el resumen de cada jornada (`src/dev/saveReport.ts`), para ajustar
 * la dificultad con partidas de verdad. La cabecera propia impide que escriba ahí otra página web.
 */
const dayReports: Plugin = {
  name: 'registro-de-jornadas',
  apply: 'serve',
  configureServer({ middlewares }) {
    middlewares.use('/__registro', (request, response) => {
      const end = (status: number) => {
        response.statusCode = status;
        response.end();
      };
      if (request.method !== 'POST' || request.headers['x-pansin'] !== 'registro') return end(403);
      let text = '';
      request.setEncoding('utf8');
      request.on('data', (chunk: string) => {
        if (text.length < 200_000) text += chunk;
      });
      request.on('end', () => {
        const name = new Date().toISOString().replace(/[:.]/g, '-');
        mkdirSync(`${root}/registros`, { recursive: true });
        writeFileSync(`${root}/registros/${name}.txt`, text);
        end(204);
      });
    });
  },
};

/**
 * Las copias de trabajo de los agentes viven dentro del proyecto, en `.worktrees`. Sin esto, Vite las toma
 * por parte del juego: con decenas de copias tarda más de un minuto en atender la primera página.
 */
export default defineConfig({
  plugins: [dayReports],
  // Rutas relativas: en itch.io el juego no está en la raíz de la web.
  base: './',
  // Solo las que cuelgan de esta carpeta: con `**/.worktrees/**`, una copia se ignoraría a sí misma.
  server: { watch: { ignored: [`${root}/.worktrees/**`, `${root}/registros/**`] } },
  // Dónde busca las librerías que usa el juego: solo en las páginas de la raíz.
  optimizeDeps: { entries: ['*.html'] },
});
