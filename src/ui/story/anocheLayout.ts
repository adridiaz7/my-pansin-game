/** Dónde va cada cosa de «Anoche», en píxeles de juego y sin Phaser. */
import type { Rect } from '../coords';

/**
 * La fachada. **Para poner la definitiva:** cargar su imagen (1200×540 píxeles de juego, guardada a
 * 2400×1080, centrada en la zona segura), dar aquí su clave en `FACADE_TEXTURE` y ajustar los tres
 * rectángulos a sus huecos. Con `null` se dibuja por código (`anocheArt.ts`).
 */
export const FACADE_TEXTURE: string | null = null;
/** El dormitorio. */
export const BEDROOM: Rect = { x: 330, y: 188, width: 300, height: 150 };
/** El baño, abajo a la derecha: por esa ventana ve pasar Pansin a los enanos en la viñeta 2. */
export const BATHROOM: Rect = { x: 655, y: 335, width: 185, height: 150 };
export const DOOR: Rect = { x: 415, y: 368, width: 130, height: 137 };
/** Donde la casa toca la acera. */
export const GROUND_Y = 505;

/**
 * Las siluetas y el zapato. Las imágenes se tiñen de tinta: cambiar una es cambiar su clave. `shoe` en
 * `null` es el zapato dibujado por código.
 */
export const ANOCHE_SILHOUETTES = {
  toilet: 'historia_pansin_bano',
  drama: 'historia_pansin_drama',
  belly: 'historia_pansin_barriga',
  amada: 'anoche_amada',
  shoe: null as string | null,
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
export const SHOE = { x: 500, y: 509, fromY: 400 };

/** El centro del título: en el tercio de arriba, que está despejado. */
export const TITLE = { x: 480, y: 106, fromY: -130 };
