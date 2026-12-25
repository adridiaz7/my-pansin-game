import { defineConfig } from 'vite';

/** Con barras normales, también en Windows: es lo que entienden los patrones de Vite. */
const root = import.meta.dirname.replaceAll('\\', '/');

/**
 * Las copias de trabajo de los agentes viven dentro del proyecto, en `.worktrees`. Sin esto, Vite las toma
 * por parte del juego: con decenas de copias tarda más de un minuto en atender la primera página.
 */
export default defineConfig({
  // Solo las que cuelgan de esta carpeta: con `**/.worktrees/**`, una copia se ignoraría a sí misma.
  server: { watch: { ignored: [`${root}/.worktrees/**`] } },
  // Dónde busca las librerías que usa el juego: solo en las páginas de la raíz.
  optimizeDeps: { entries: ['*.html'] },
});
