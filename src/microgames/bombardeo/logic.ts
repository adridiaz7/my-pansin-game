import type { Plan } from '../cazar/logic';
import type { Difficulty } from '../types';

/** Lo que lanza el miniboss en cada dificultad. Las reglas son las de `cazar`. */
export const WAVES: Readonly<Record<Difficulty, Plan>> = {
  1: { buns: 11, toilets: 4, speed: 90, attack: { over: 0.6, slams: 2 } },
  2: { buns: 13, toilets: 5, speed: 105, attack: { over: 0.6, slams: 3 } },
  3: { buns: 15, toilets: 6, speed: 120, attack: { over: 0.6, slams: 4 }, dashMs: 1_600 },
};
