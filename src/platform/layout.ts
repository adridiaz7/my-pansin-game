import { GAME_HEIGHT, GAME_WIDTH, INTEGER_SCALE_MIN_FILL, MAX_GAME_WIDTH } from '../config';

export interface Viewport {
  /** Tamaño disponible en píxeles CSS. */
  width: number;
  height: number;
  /** devicePixelRatio: píxeles físicos por cada píxel CSS. */
  dpr: number;
}

export interface Layout {
  /** Píxeles físicos por píxel de juego. */
  scale: number;
  /** Ancho interno del lienzo: 960 más las extensiones laterales. */
  gameWidth: number;
  /** Píxeles CSS por píxel de juego. */
  zoom: number;
  /** Posición del lienzo en píxeles CSS, siempre sobre un píxel físico entero. */
  left: number;
  top: number;
}

/** Calcula cómo se ve el juego en una pantalla (ESPECIFICACIONES §3). */
export function computeLayout({ width, height, dpr }: Viewport): Layout {
  const physicalWidth = Math.max(1, Math.round(width * dpr));
  const physicalHeight = Math.max(1, Math.round(height * dpr));
  const fit = Math.min(physicalWidth / GAME_WIDTH, physicalHeight / GAME_HEIGHT);
  const whole = Math.floor(fit);
  const scale = whole >= 1 && whole / fit >= INTEGER_SCALE_MIN_FILL ? whole : fit;

  // Par, para que el margen a cada lado de la zona segura sea un número entero.
  const available = Math.floor(physicalWidth / scale / 2) * 2;
  const gameWidth = Math.min(MAX_GAME_WIDTH, Math.max(GAME_WIDTH, available));

  const offset = (physical: number, game: number) =>
    Math.max(0, Math.floor((physical - game * scale) / 2)) / dpr;

  return {
    scale,
    gameWidth,
    zoom: scale / dpr,
    left: offset(physicalWidth, gameWidth),
    top: offset(physicalHeight, GAME_HEIGHT),
  };
}
