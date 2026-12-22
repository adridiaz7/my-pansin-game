import { COUNTER_TOP } from '../../config';
import { CLIENT_SPRITE } from '../client/clientArt';
import type { Rect } from '../coords';

/** Huecos de la cola, en píxeles de juego (ESPECIFICACIONES §3.2). El [0] es el atendido. */
export const SLOT_X = [160, 420, 570, 720];

/** Bocadillo del atendido, entre él y el segundo de la cola. */
export const BUBBLE: Rect = { x: 232, y: 22, width: 100, height: 88 };

/** Zona tocable de un hueco: lo que asoma del cliente sobre el mostrador. */
export function slotRect(slot: number): Rect {
  return {
    x: SLOT_X[slot]! - CLIENT_SPRITE.width / 2,
    y: COUNTER_TOP.normal - CLIENT_SPRITE.height,
    width: CLIENT_SPRITE.width,
    height: CLIENT_SPRITE.height,
  };
}
