/** Dónde va cada cosa de «Partida de rol», en píxeles de juego. Sin Phaser. */
import type { Point } from '../../ui/coords';

/** Lo que se va ganando, arriba de la mesa: seis cuadernillos y el dado. */
export const SHELF = {
  box: { x: 414, y: 144, width: 428, height: 74 },
  /** Centro del primer cuadernillo y lo que hay de uno a otro. */
  first: { x: 450, y: 181 },
  step: 48,
  die: { x: 760, y: 181 },
};
export const bookletAt = (i: number): Point => ({
  x: SHELF.first.x + SHELF.step * i,
  y: SHELF.first.y,
});

/** La orden de la prueba y su barra de tiempo. */
export const ORDER: Point = { x: 628, y: 246 };
export const TIMER = { x: 498, y: 274, width: 260, height: 12 };

/** El dado enorme. */
export const DIE = { x: 628, y: 396, radius: 84 };

/** A qué distancia cuenta cada toque. */
export const REACH = { die: 104, bug: 58, knob: 50, rune: 46, pigeon: 50, finale: 124 };

/** El bicho de «¡ATACA!», que no para: dos vaivenes que no coinciden. */
export function bugAt(elapsedMs: number, id: number): Point {
  const phase = id * 2.4;
  return {
    x: 634 + Math.sin(elapsedMs * 0.0016 + phase) * 210,
    y: 408 + Math.sin(elapsedMs * 0.0027 + phase * 1.7) * 76,
  };
}

/** El cofre de «¡ABRE!»: sus cerrojos se corren hacia la derecha. */
export const BOLTS = { x: 520, travel: 216, y: [358, 456] } as const;
export const knobAt = (bolt: number, amount: number): Point => ({
  x: BOLTS.x + BOLTS.travel * Math.max(0, Math.min(1, amount)),
  y: BOLTS.y[bolt]!,
});

/** Los huecos de las runas de «¡HECHIZO!», desordenados a propósito. */
export const RUNES: readonly Point[] = [
  { x: 450, y: 350 },
  { x: 582, y: 462 },
  { x: 704, y: 344 },
  { x: 842, y: 456 },
];

/** La paloma viene del gigante y sube en arco hasta el manual. */
const PIGEON_PATH = [
  { x: 356, y: 456 },
  { x: 318, y: 190 },
  { x: 450, y: 190 },
] as const;

export function pigeonAt(flight: number): Point {
  const t = Math.max(0, Math.min(1, flight));
  const [a, b, c] = PIGEON_PATH;
  const u = 1 - t;
  return {
    x: u * u * a.x + 2 * u * t * b.x + t * t * c.x,
    y: u * u * a.y + 2 * u * t * b.y + t * t * c.y,
  };
}

/** Lo que hay que arrastrarla hacia la izquierda para que vuelva con él, y dónde va a parar. */
export const RETURN_DX = 40;
export const GIANT: Point = { x: 150, y: 260 };
export const returned = (from: Point, to: Point) => to.x - from.x <= -RETURN_DX;
