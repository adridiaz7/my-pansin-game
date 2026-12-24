import type { Rect } from '../coords';

/** Dónde va cada cosa del panel de la partida guardada, sin Phaser: así los tests saben dónde tocar. */
export const MENU_PANEL: Rect = { x: 200, y: 120, width: 560, height: 300 };

/**
 * Izquierda y derecha. Al pedir confirmación, «Sí, borrar» pasa a la izquierda: un doble toque en
 * «Partida nueva», que está a la derecha, cae en «No, volver» y no borra nada.
 */
export const MENU_BUTTONS: { left: Rect; right: Rect } = {
  left: { x: 230, y: 300, width: 240, height: 80 },
  right: { x: 490, y: 300, width: 240, height: 80 },
};
