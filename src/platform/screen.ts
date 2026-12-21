import * as Phaser from 'phaser';
import { GAME_HEIGHT } from '../config';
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

    if (game.scale.width !== layout.gameWidth) {
      game.scale.resize(layout.gameWidth, GAME_HEIGHT);
    }
    // En modo NONE, Phaser solo reescribe el tamaño CSS del lienzo al fijar el zoom.
    game.scale.setZoom(layout.zoom);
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
