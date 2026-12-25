import { isBossId, type BossId } from '../core/bosses';
import { sculptureGame } from '../ui/boss/sculpture/sculptureGame';
import type { BossGameDefinition } from './types';

/**
 * Cada carpeta con el nombre de un jefe es su juego, y exporta `bossGame` en su `index.ts`. Se buscan solas:
 * así varios agentes añaden juegos a la vez sin tocar la misma línea.
 */
const found = import.meta.glob<BossGameDefinition>('./*/index.ts', {
  eager: true,
  import: 'bossGame',
});

const games: Partial<Record<BossId, BossGameDefinition>> = { alcalde: sculptureGame };
for (const [path, game] of Object.entries(found)) {
  const id = path.split('/')[1]!;
  if (!isBossId(id)) throw new Error(`La carpeta bossgames/${id} no es de ningún jefe`);
  games[id] = game;
}

/** El juego propio de cada jefe. Los que no están piden, mientras tanto, productos de la tienda. */
export const BOSS_GAMES: Readonly<typeof games> = games;
