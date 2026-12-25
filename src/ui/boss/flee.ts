import { GAME_WIDTH } from '../../config';
import type { Actor } from '../shop/queueModel';

/** Píxeles de juego por milisegundo: bastante más que andando por la cola. */
const RUN_SPEED = 1.1;

/**
 * Los clientes a la carrera cuando llega el jefe: dónde está cada uno a los `ms` de empezar a huir. Con 0
 * siguen quietos donde estaban.
 */
export function fleeing(actors: readonly Actor[], ms: number): Actor[] {
  return actors.map((actor, index) => {
    if (ms <= 0) return actor;
    const side = actor.x < GAME_WIDTH / 2 ? -1 : 1;
    return {
      ...actor,
      x: actor.x + side * RUN_SPEED * ms,
      drop: Math.abs(Math.sin(ms / 55 + index)) * 0.1,
      swayX: Math.sin(ms / 40 + index) * 5,
    };
  });
}
