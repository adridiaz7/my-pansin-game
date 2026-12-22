import * as Phaser from 'phaser';
import { GAME_HEIGHT, RENDER_SCALE } from '../config';
import { computeLayout } from './layout';

export interface ScreenOptions {
  /** Elemento que ocupa toda la ventana y contiene el lienzo. */
  container: HTMLElement;
  /** Aviso de girar el dispositivo. */
  rotateNotice: HTMLElement;
  /** true mientras el aviso tapa el juego. */
  onBlockedChange(blocked: boolean): void;
}

/**
 * Ajusta el lienzo a la pantalla y lo mantiene al redimensionar, girar o cambiar de monitor.
 * Devuelve la función que retira los listeners.
 */
export function attachScreen(game: Phaser.Game, options: ScreenOptions): () => void {
  const { container, rotateNotice, onBlockedChange } = options;
  const coarsePointer = window.matchMedia('(pointer: coarse)');
  let dprQuery: MediaQueryList | undefined;

  const apply = () => {
    const width = container.clientWidth;
    const height = container.clientHeight;
    const layout = computeLayout({ width, height, dpr: window.devicePixelRatio });

    // El lienzo se dibuja al doble que las medidas de juego del layout.
    const canvasWidth = layout.gameWidth * RENDER_SCALE;
    if (game.scale.width !== canvasWidth) {
      game.scale.resize(canvasWidth, GAME_HEIGHT * RENDER_SCALE);
    }
    // En modo NONE, Phaser solo reescribe el tamaño CSS del lienzo al fijar el zoom.
    game.scale.setZoom(layout.zoom / RENDER_SCALE);
    game.canvas.style.left = `${layout.left}px`;
    game.canvas.style.top = `${layout.top}px`;
    // Actualiza la posición que usa Phaser tras mover el lienzo.
    game.scale.refresh();

    const blocked = coarsePointer.matches && height > width;
    rotateNotice.hidden = !blocked;
    onBlockedChange(blocked);
  };

  // La consulta solo vale para el dpr actual: hay que renovarla cada vez que cambia.
  const watchDpr = () => {
    dprQuery?.removeEventListener('change', onDprChange);
    dprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    dprQuery.addEventListener('change', onDprChange);
  };
  const onDprChange = () => {
    watchDpr();
    apply();
  };

  window.addEventListener('resize', apply);
  watchDpr();
  apply();

  return () => {
    window.removeEventListener('resize', apply);
    dprQuery?.removeEventListener('change', onDprChange);
  };
}
