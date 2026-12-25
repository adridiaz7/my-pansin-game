/** Dónde va cada cosa de «Anoche» y del menú, en píxeles de juego y sin Phaser. */
import type { Rect } from '../coords';

/**
 * **Las piezas que son imagen.** Para cambiar una: su original en `ref/`, su ficha en `tools/` y, si
 * cambia de nombre, su clave aquí. Las de la fachada tienen además sus huecos justo debajo.
 */
export const ART = {
  /** 1248×588 de juego, centrada en la zona segura. */
  facade: 'noche_fachada',
  shoe: 'anoche_zapato',
  book: 'anoche_libro',
  planks: {
    pansin: 'menu_tablon_pansin',
    shitty: 'menu_tablon_shitty',
    bakery: 'menu_tablon_bakery',
  },
  signs: {
    plain: 'menu_cartel_liso',
    wavy: 'menu_cartel_ondulado',
    boarded: 'menu_cartel_tapiado',
    small: 'menu_cartel_pequeno',
  },
};

/** El dormitorio: el hueco amarillo de arriba, medido en la imagen. */
export const BEDROOM: Rect = { x: 330, y: 211, width: 238, height: 115 };
/** El baño, abajo a la derecha: por esa ventana ve pasar Pansin a los enanos en la viñeta 2. */
export const BATHROOM: Rect = { x: 610, y: 335, width: 200, height: 127 };
export const DOOR: Rect = { x: 424, y: 371, width: 113, height: 131 };

/** Las siluetas: se tiñen de tinta, así que cambiar una es cambiar su clave. */
export const ANOCHE_SILHOUETTES = {
  toilet: 'historia_pansin_bano',
  drama: 'historia_pansin_drama',
  belly: 'historia_pansin_barriga',
  amada: 'anoche_amada',
};

/** La comitiva: ella tumbada sobre los tres enanos. Cruza por la calle, por delante de la casa. */
export const CARRY = {
  /** Lo que mide ella tumbada, de la coronilla a los pies. */
  length: 340,
  /** La mitad de lo que ocupa la comitiva entera, con el brazo que saluda. */
  halfLength: 200,
  groundY: 529,
};

/** El zapato perdido, ya en el suelo: delante de la puerta. */
export const SHOE = { x: 480, y: 514, fromY: 400 };
