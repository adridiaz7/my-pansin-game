import type { Rect } from '../coords';
import { REPUTATION_ROLL } from '../day/reputationRoll';

/**
 * El botón de silencio, sin Phaser. A la izquierda, bajo el rollo de la reputación: es el único
 * hueco que no tapa nada tocable en ninguna pantalla.
 */
export const MUTE_BUTTON: Rect = { x: 0, y: 54, width: 80, height: 80 };
/** El dibujo es pequeño y va centrado bajo el rollo, justo encima del mostrador. */
export const MUTE_ICON = { x: REPUTATION_ROLL.x, y: 105, radius: 13 };
