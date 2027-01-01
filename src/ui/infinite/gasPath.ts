import { GAME_WIDTH } from '../../config';
import type { Point } from '../coords';

/** Por dónde va la nube antes de ser Ventosín: pulula por el mostrador hasta que huele el chorizo. Solo números. */

export interface Spot extends Point {
  /** Su alto, en píxeles. */
  size: number;
}
const SIZE = 60;
/** Donde deja de ser una nube: ahí sale él. */
export const REVEAL: Spot = { x: 424, y: 300, size: 70 };
/** El cliente y su bocadillo. */
const SCENT: Point = { x: 289, y: 84 };

/** Da vueltas por todo el mostrador, con rizos, sin meterse en la cola ni en la columna. */
export function wanderAt(timeMs: number): Spot {
  const q = (timeMs / 1_000) * 0.55;
  return {
    x: 430 + Math.sin(q) * 315 + Math.sin(q * 3.1) * 50,
    y: 322 + Math.sin(q * 1.7 + 1) * 122 + Math.cos(q * 3.1) * 38,
    size: SIZE,
  };
}
export const WANDER_BOUNDS = { left: 50, right: GAME_WIDTH - 130, top: 150, bottom: 500 };

/** Se para y olisquea, va al bocata, lo ronda y vuelve al centro. */
export const SMELL = { sniffs: [550, 900], dash: 1_300, back: 2_550, ends: 3_000 } as const;
export function smellAt(ms: number, from: Spot): Spot {
  if (ms < SMELL.dash) {
    const sniff = Math.abs(Math.sin(ms / 62)) * 7;
    return { ...from, size: from.size + sniff };
  }
  if (ms >= SMELL.back) return REVEAL;
  const s = (ms - SMELL.dash) / 1_000;
  const reach = 96 - s * 18;
  return {
    x: SCENT.x + Math.cos(s * 9) * reach * 1.3,
    y: SCENT.y + Math.sin(s * 9) * reach * 0.7,
    size: SIZE,
  };
}
