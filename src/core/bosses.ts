import { STORY_DAYS } from '../config';
import { createRng, randomInt } from './rng';

/** Los siete jefes, uno por día (GDD §6.3). */
export const BOSS_IDS = [
  'alcalde',
  'bohemio',
  'escritor',
  'gigante',
  'pirata',
  'informatico',
  'dormilon',
] as const;
export type BossId = (typeof BOSS_IDS)[number];

export const isBossId = (text: string): text is BossId =>
  (BOSS_IDS as readonly string[]).includes(text);

/** El presidente abre la semana: presenta el barrio y enseña cómo va un jefe. */
export const FIRST_BOSS: BossId = 'alcalde';

/**
 * Quién viene ese día (GDD §6.3). Los demás se barajan como un mazo, así que no repiten. El orden sale
 * entero de la semilla de la partida: no hace falta guardarlo y al continuarla viene el mismo.
 */
export function bossForDay(seed: string, day: number): BossId {
  if (!Number.isInteger(day) || day < 1 || day > STORY_DAYS) {
    throw new RangeError(`No hay jefe para el día ${day}`);
  }
  const deck = BOSS_IDS.filter((id) => id !== FIRST_BOSS);
  const rng = createRng(`${seed}/orden-jefes`);
  for (let last = deck.length - 1; last > 0; last--) {
    const other = randomInt(rng, 0, last);
    [deck[last], deck[other]] = [deck[other]!, deck[last]!];
  }
  return [FIRST_BOSS, ...deck][day - 1]!;
}
