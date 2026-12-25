/** Dónde va cada cosa de «Ramen contra ventanas», en píxeles de juego. Sin Phaser. */
import type { Point, Rect } from '../../ui/coords';
import type { Popup } from './logic';

/** La nota de la receta, arriba de la mesa. */
export const NOTE: Rect = { x: 322, y: 144, width: 612, height: 106 };
/** El cuenco: el centro de su boca, sus radios y dónde apoya. */
export const BOWL = { x: 466, y: 352, rx: 136, ry: 50, bottom: 482 };
/** Donde se sueltan los ingredientes y se hacen los gestos. */
export const BOWL_ZONE: Rect = { x: 316, y: 258, width: 300, height: 260 };
/** La bandeja, en tres columnas. */
export const TRAY: Rect = { x: 626, y: 260, width: 308, height: 258 };
const COLUMNS = 3;
const CELL = { width: 98, height: 82 };

export const cellRect = (slot: number): Rect => ({
  x: TRAY.x + 7 + (slot % COLUMNS) * CELL.width,
  y: TRAY.y + 6 + Math.floor(slot / COLUMNS) * CELL.height,
  ...CELL,
});

export const POPUP = { width: 264, height: 136 };
/** El lado de la X: de sobra para un dedo. */
export const CLOSE = 52;

/** Siempre dentro de la mesa, encima de lo que tape. */
export function popupRect({ over, jitter }: Pick<Popup, 'over' | 'jitter'>): Rect {
  const { width, height } = POPUP;
  const at =
    over === 'tray'
      ? {
          x: TRAY.x + jitter.x * (TRAY.width - width),
          y: TRAY.y + jitter.y * (TRAY.height - height),
        }
      : { x: NOTE.x + jitter.x * 90, y: NOTE.y + jitter.y * 22 };
  return { ...at, width, height };
}

export function closeRect(popup: Pick<Popup, 'over' | 'jitter' | 'corner'>): Rect {
  const { x, y, width, height } = popupRect(popup);
  const inset = 5;
  return {
    x: popup.corner % 2 ? x + inset : x + width - CLOSE - inset,
    y: popup.corner < 2 ? y + inset : y + height - CLOSE - inset,
    width: CLOSE,
    height: CLOSE,
  };
}

/** La ventana del final y sus dos botones. */
export const DIALOG: Rect = { x: 362, y: 158, width: 532, height: 344 };
export const BUTTONS: readonly [Rect, Rect] = [
  { x: 394, y: 374, width: 220, height: 96 },
  { x: 642, y: 374, width: 220, height: 96 },
];

export const centerOf = ({ x, y, width, height }: Rect): Point => ({
  x: x + width / 2,
  y: y + height / 2,
});
export const contains = (rect: Rect, { x, y }: Point) =>
  x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;

/** Lo que hay que recorrer de lado a lado para que cuente una pasada. */
export const STIR_PASS = 70;

/** Sigue al dedo al remover: `true` cada vez que completa una ida o una vuelta. */
export function createStirrer(startX: number) {
  let anchor = startX;
  let direction = 0;
  return (x: number): boolean => {
    const moved = x - anchor;
    // Sigue en la misma dirección: el punto de vuelta avanza con él.
    if (direction !== 0 && Math.sign(moved) === direction) {
      anchor = x;
      return false;
    }
    if (Math.abs(moved) < STIR_PASS) return false;
    direction = Math.sign(moved);
    anchor = x;
    return true;
  };
}
