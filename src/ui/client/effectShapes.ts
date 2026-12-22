import type { Point } from '../coords';
import { SMOKE_FRAMES } from './moodEffects';

/** Geometría del sudor y el humo, en píxeles de juego. El color y el trazo los pone la vista. */

/** Grosor del contorno de tinta, como el de los sprites. */
export const INK_WIDTH = 1.25;

export interface Puff extends Point {
  radius: number;
}

const PUFFS = 3;

/** Bocanadas que salen de una oreja: escalonadas, se alejan, suben y crecen. */
export function smokePuffs(origin: Point & { direction: -1 | 1 }, frame: number): Puff[] {
  return Array.from({ length: PUFFS }, (_, puff) => {
    const age = (frame + (puff * SMOKE_FRAMES) / PUFFS) % SMOKE_FRAMES;
    return {
      x: origin.x + origin.direction * (2 + age * 1.8),
      y: origin.y - age * 2,
      radius: 1.5 + age * 0.55,
    };
  });
}

const DROP = { height: 9, radius: 3.5, arcSteps: 16 };

/** La gota: punta arriba y panza redonda; `slide` es cuánto ha resbalado. */
export function sweatShape(tip: Point, slide: number): { outline: Point[]; shine: Puff } {
  const top = tip.y + slide;
  const centerY = top + DROP.height - DROP.radius;
  // Ángulo desde la vertical en el que la recta que sale de la punta toca la panza.
  const tangent = Math.acos(DROP.radius / (centerY - top));
  const arc = Array.from({ length: DROP.arcSteps + 1 }, (_, i) => {
    const angle = tangent + ((2 * Math.PI - 2 * tangent) * i) / DROP.arcSteps;
    return {
      x: tip.x + DROP.radius * Math.sin(angle),
      y: centerY - DROP.radius * Math.cos(angle),
    };
  });
  return {
    outline: [{ x: tip.x, y: top }, ...arc],
    shine: { x: tip.x - 1.3, y: centerY + 0.3, radius: 1 },
  };
}
