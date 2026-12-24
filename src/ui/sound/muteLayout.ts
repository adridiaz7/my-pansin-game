import type { Rect } from '../coords';

/**
 * El botón de silencio, sin Phaser. A la izquierda, bajo el rollo de la reputación: es el único
 * hueco que no tapa nada tocable en ninguna pantalla.
 */
export const MUTE_BUTTON: Rect = { x: 0, y: 54, width: 80, height: 80 };
/** El dibujo es pequeño y va abajo de la zona tocable, libre del rollo. */
export const MUTE_ICON = { x: 28, y: 114, radius: 15 };
