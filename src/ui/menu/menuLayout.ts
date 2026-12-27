/** Dónde va cada cosa del menú principal, en píxeles de juego y sin Phaser. */
import type { Rect } from '../coords';

export type PlankId = 'pansin' | 'bakery' | 'shitty';

/**
 * Los tres tablones del título: su tamaño, y dónde quedan antes de que llegue SHITTY (`y`) y después
 * de que los aplaste (`crushY` y `tilt`, en grados). `x` e `y` son su centro. Las proporciones son las
 * de la madera dibujada, para que ponerla no mueva nada.
 */
export const PLANKS: Record<
  PlankId,
  { width: number; height: number; x: number; y: number; crushY: number; tilt: number }
> = {
  pansin: { width: 460, height: 90, x: 540, y: 64, crushY: 57, tilt: -2.5 },
  bakery: { width: 450, height: 90, x: 540, y: 258, crushY: 264, tilt: 2.5 },
  // Su sitio sale del clavo: `y` es la del centro ya en reposo.
  shitty: { width: 370, height: 96, x: 540, y: 160, crushY: 160, tilt: 0 },
};

/** El clavo del que cuelga SHITTY: dónde está clavado y en qué punto del tablón, desde su centro. */
export const NAIL = { x: 398, y: 105, local: { x: -148, y: -36 } };

export type SignId = 'continue' | 'newGame' | 'story' | 'infinite';

export const signItems = (saved: boolean): SignId[] =>
  saved ? ['continue', 'newGame', 'infinite'] : ['story', 'infinite'];

/** El poste de los carteles, a la izquierda de la casa: su centro, su grosor y dónde se clava. */
export const POST = { x: 112, width: 24, bottom: 512, above: 16 };
/** Los carteles, uno bajo otro; el primero, la opción principal, algo más ancho. */
const SIGNS = { main: 186, rest: 170, height: 80, gap: 3, bottom: 492 };
/** La tabla es más baja que la zona que se toca, que es para el dedo. */
export const BOARD_HEIGHT = 60;

/** Dónde se toca cada cartel. */
export function signRects(count: number): Rect[] {
  const { main, rest, height, gap, bottom } = SIGNS;
  const top = bottom - count * height - (count - 1) * gap;
  return Array.from({ length: count }, (_, i) => {
    const width = i === 0 ? main : rest;
    return { x: POST.x - width / 2, y: top + i * (height + gap), width, height };
  });
}

/** El tablero de «¿Seguro?» y de los ajustes, a la derecha de la columna de carteles. */
export const PANEL: Rect = { x: 290, y: 140, width: 560, height: 310 };

export const CONFIRM_BUTTONS: { erase: Rect; cancel: Rect } = {
  erase: { x: 320, y: 336, width: 240, height: 88 },
  cancel: { x: 580, y: 336, width: 240, height: 88 },
};

/** La hoja de los créditos. */
export const CREDITS_PANEL: Rect = { x: 80, y: 26, width: 800, height: 488 };

/** El zapato que ella perdió guarda los ajustes. Se toca entero, con margen para el dedo. */
export const SHOE_BUTTON: Rect = { x: 430, y: 440, width: 100, height: 96 };
/** Su etiqueta, al lado, y la boca del zapato: de ahí sale todo. */
export const SHOE_TAG: Rect = { x: 526, y: 494, width: 84, height: 28 };
export const SHOE_MOUTH = { x: 462, y: 476 };

/** Lo que sale del zapato, atado a él con cordones. */
export const SETTINGS_BUTTONS: { sound: Rect; replay: Rect; credits: Rect; back: Rect } = {
  sound: { x: 176, y: 290, width: 240, height: 96 },
  replay: { x: 546, y: 292, width: 224, height: 92 },
  // Cuelga del de «Anoche».
  credits: { x: 563, y: 398, width: 190, height: 82 },
  // El cartel cuadrado y pequeño.
  back: { x: 429, y: 246, width: 104, height: 88 },
};
