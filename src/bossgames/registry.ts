import type { BossId } from '../core/bosses';
import { sculptureGame } from '../ui/boss/sculpture/sculptureGame';
import { writerGame } from './escritor';
import type { BossGameDefinition } from './types';

/** El juego propio de cada jefe. Los que no están piden, mientras tanto, productos de la tienda. */
export const BOSS_GAMES: Readonly<Partial<Record<BossId, BossGameDefinition>>> = {
  alcalde: sculptureGame,
  escritor: writerGame,
};
