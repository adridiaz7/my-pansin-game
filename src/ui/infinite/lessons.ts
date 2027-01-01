import type { GuideLine } from '../../core/infinite/guide';
import type { Rect } from '../coords';
import type { Spot } from './gasPath';
import type { VentosinPose } from './sprites';

/** Cómo se pone en escena cada frase de Ventosín: su pose, qué queda iluminado y, si aún va suelto, dónde se pone. */
export interface Lesson {
  pose: VentosinPose;
  /** Lo único que se ve: lo demás se oscurece, como en el tutorial de la historia. */
  focus?: Rect;
  at?: Spot;
}

const column = (y: number, height: number): Rect => ({ x: 838, y, width: 116, height });
const CUSTOMER: Rect = { x: 88, y: 3, width: 258, height: 118 };
const SANDWICHES = column(216, 58);
const RELICS = column(376, 60);
const TOILET = column(418, 120);
const CARDS: Rect = { x: 186, y: 448, width: 476, height: 72 };
const BESIDE_COLUMN: Spot = { x: 716, y: 318, size: 196 };

export const LESSONS: Partial<Record<GuideLine, Lesson>> = {
  halt: { pose: 'stop' },
  chorizo: { pose: 'talk', focus: CUSTOMER },
  goGet: { pose: 'point', focus: CUSTOMER },
  loaded: { pose: 'point', focus: SANDWICHES, at: BESIDE_COLUMN },
  trustMe: { pose: 'quiet', focus: SANDWICHES, at: BESIDE_COLUMN },
  name: { pose: 'talk', focus: SANDWICHES, at: BESIDE_COLUMN },
  turned: { pose: 'point', focus: TOILET },
  ifFive: { pose: 'point', focus: TOILET },
  overflow: { pose: 'stop', focus: TOILET },
  plunger: { pose: 'stop', focus: RELICS },
  getThree: { pose: 'point', focus: RELICS },
  cards: { pose: 'talk', focus: CARDS },
  pickOne: { pose: 'quiet', focus: CARDS },
  useIt: { pose: 'point', focus: column(376, 162) },
  clean: { pose: 'quiet', focus: column(376, 162) },
  ready: { pose: 'point', focus: column(130, 146) },
};

/** Mientras dice que con cinco rebosa, el váter se llena de mentira: cuántos se ven, según lo que lleva hablando. */
export function pretended(line: GuideLine | undefined, ms: number, inside: number): number | null {
  if (line === 'overflow') return 5;
  if (line !== 'ifFive') return null;
  return Math.min(5, Math.max(1, inside) + Math.max(0, Math.floor((ms - 300) / 420)));
}
