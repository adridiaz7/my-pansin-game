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
  /** Cada habitación, con la luz encendida y apagada. */
  bedroom: { lit: 'anoche_dormitorio', dark: 'anoche_dormitorio_oscuro' },
  bathroom: { lit: 'anoche_bano', dark: 'anoche_bano_oscuro' },
  /** La refriega a oscuras, en tres dibujos que se turnan. */
  fight: ['anoche_pelea_1', 'anoche_pelea_2', 'anoche_pelea_3'],
  /** Los enanos en sombra: los dos pasos del que carga y el cabezón que asoma. */
  dwarf: { steps: ['anoche_enano_paso_1', 'anoche_enano_paso_2'], peek: 'anoche_enano_asoma' },
  /** Ella en volandas. */
  carried: 'anoche_volandas',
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

/** Los tres cabezones del dormitorio: a qué altura de la ventana asoman y cada cual más gordo. */
export const HEADS = [
  { x: 40, width: 58 },
  { x: 200, width: 68 },
  { x: 122, width: 86 },
];

/** Las siluetas: se tiñen de tinta, así que cambiar una es cambiar su clave. */
export const ANOCHE_SILHOUETTES = {
  toilet: 'historia_pansin_bano',
  drama: 'historia_pansin_drama',
  belly: 'historia_pansin_barriga',
  amada: 'anoche_amada',
};

/** La comitiva: ella tumbada sobre los tres enanos. Sale por la puerta y se va por la calle. */
export const CARRY = {
  /** Lo que mide ella tumbada, de la coronilla a los pies. */
  length: 372,
  /** Alto de los enanos hasta la punta de los dedos. */
  dwarfHeight: 134,
  /** La mitad de lo que ocupa la comitiva entera, con el brazo que saluda. */
  halfLength: 200,
  groundY: 529,
  /** En el umbral: lo que caben por la puerta y por dónde pisan. */
  door: { scale: 0.3, groundY: 502 },
  /** Alto de un enano trepando. */
  climberHeight: 104,
};

/** El zapato perdido, ya en el suelo: delante de la puerta. */
export const SHOE = { x: 480, y: 514, fromY: 400 };
