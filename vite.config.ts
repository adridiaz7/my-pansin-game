import { defineConfig } from 'vite';

/**
 * Las copias de trabajo de los agentes viven dentro del proyecto, en `.worktrees`. Sin esto, Vite las toma
 * por parte del juego: con decenas de copias tarda más de un minuto en atender la primera página.
 */
export default defineConfig({
  server: { watch: { ignored: ['**/.worktrees/**'] } },
  // Dónde busca las librerías que usa el juego: solo en las páginas de la raíz.
  optimizeDeps: { entries: ['*.html'] },
});
