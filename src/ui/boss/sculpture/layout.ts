import type { Mark, StatuePart } from '../../../core/sculpture';
import type { Point } from '../../coords';

/** Dónde va cada cosa del juego de la estatua, en píxeles de juego. Sin Phaser: lo usan la vista y los tests. */

export const STATUE = { x: 628, top: 176, scale: 0.5 };
/** Medidas del archivo de la estatua. */
export const STATUE_IMAGE = { width: 357, height: 600 };

/** Franja de cada parte: `y` y `bottom` en pantalla, y `half`, la mitad de lo que ocupa a lo ancho. */
export const BANDS: Record<StatuePart, { y: number; bottom: number; half: number }> = {
  quiff: { y: 176, bottom: 208, half: 46 },
  face: { y: 208, bottom: 278, half: 52 },
  chest: { y: 278, bottom: 331, half: 78 },
  belly: { y: 331, bottom: 398, half: 80 },
  trousers: { y: 398, bottom: 446, half: 54 },
  shoes: { y: 446, bottom: 476, half: 62 },
  pedestal: { y: 476, bottom: 514, half: 104 },
};

/** Lo que perdona el dedo alrededor de una marca y del tenedor. */
export const REACH = { mark: 46, hand: 64 };

/** De dónde sale el tenedor: del puño del alcalde. */
export const FIST = { x: 200, y: 296 };

export const markAt = ({ part, spot }: Pick<Mark, 'part' | 'spot'>): Point => {
  const { y, bottom, half } = BANDS[part];
  return { x: STATUE.x + (spot / 2 - 1) * half * 0.8, y: (y + bottom) / 2 };
};

/** El centro del tenedor, según lo que haya avanzado. */
export const handAt = ({ part, reach }: { part: StatuePart; reach: number }): Point => {
  const { y, bottom, half } = BANDS[part];
  const target = { x: STATUE.x - half * 0.7 - 24, y: (y + bottom) / 2 };
  const start = { x: FIST.x + 96, y: FIST.y };
  return {
    x: start.x + (target.x - start.x) * reach,
    y: start.y + (target.y - start.y) * reach,
  };
};

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export const touchesHand = (at: Point, hand: { part: StatuePart; reach: number } | null) =>
  hand !== null && distance(at, handAt(hand)) <= REACH.hand;

/** La marca más cercana al dedo, si alguna está a su alcance. */
export function markUnder(at: Point, marks: readonly Mark[]): Mark | undefined {
  const [nearest] = [...marks].sort((a, b) => distance(at, markAt(a)) - distance(at, markAt(b)));
  return nearest && distance(at, markAt(nearest)) <= REACH.mark ? nearest : undefined;
}

/**
 * En el bis la estatua se ve entera algo más pequeña (igual de ancho que de alto, sin deformarse), con los
 * pies donde estaban: así su cabeza queda por debajo del cartel del extra.
 */
export const BIS_STATUE = { scale: 0.76, base: 514 };

export const atBis = ({ x, y }: Point): Point => ({
  x: STATUE.x + (x - STATUE.x) * BIS_STATUE.scale,
  y: BIS_STATUE.base + (y - BIS_STATUE.base) * BIS_STATUE.scale,
});

/** Donde quieren posarse las palomas: tupé, hombros, codos y las esquinas del pedestal. */
export const PERCHES: readonly Point[] = [
  { x: 628, y: 180 },
  { x: 588, y: 284 },
  { x: 668, y: 284 },
  { x: 558, y: 358 },
  { x: 698, y: 358 },
  { x: 540, y: 478 },
  { x: 716, y: 478 },
].map(atBis);
