/** Dónde va cada cosa de «Pollo a la fuga», en píxeles de juego. Sin Phaser. */
import type { Point, Rect } from '../../ui/coords';
import { PAN_X } from './logic';

/** La sartén, en el lado izquierdo de la mesa: de su borde saltan. */
export const PAN: Point = { x: PAN_X, y: 420 };
/** La boca del cubo: hasta ahí vuelan los muslos. */
export const MOUTH_Y = 420;
export const BUCKET = { topHalf: 60, bottomHalf: 45, height: 96 };
/** El suelo, donde acaban los que no entran. */
export const FLOOR_Y = 508;
/** Lo que sube cada muslo sobre la recta que une la sartén con el cubo. */
const ARC = 208;

/** Dónde se le ve: la `x` la dice la lógica; la altura, lo que lleva volado. */
export const chickAt = (x: number, progress: number): Point => ({
  x,
  y: PAN.y + (MOUTH_Y - PAN.y) * progress - 4 * ARC * progress * (1 - progress),
});

/** Por dónde corre el pollo entero y desde dónde cae el cubo sobre él. */
export const RUN_Y = 456;
export const HOVER_Y = 246;

/** La zona donde barrer quita pelos: ancha y alta, que el dedo no tiene que apuntar. */
export const sweepZone = (bucketX: number): Rect => ({
  x: bucketX - 100,
  y: 330,
  width: 200,
  height: 194,
});

/** Los píxeles que un tramo del dedo recorre dentro de una zona. */
export function sweptLength(from: Point, to: Point, zone: Rect): number {
  let [t0, t1] = [0, 1];
  const d = { x: to.x - from.x, y: to.y - from.y };
  for (const axis of ['x', 'y'] as const) {
    const min = zone[axis];
    const max = min + (axis === 'x' ? zone.width : zone.height);
    if (d[axis] === 0) {
      if (from[axis] < min || from[axis] > max) return 0;
      continue;
    }
    const [a, b] = [(min - from[axis]) / d[axis], (max - from[axis]) / d[axis]];
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
  }
  return t1 > t0 ? (t1 - t0) * Math.hypot(d.x, d.y) : 0;
}
