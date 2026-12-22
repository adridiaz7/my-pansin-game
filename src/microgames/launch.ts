import { MICROGAME, MICROGAME_AREA } from '../config';
import { createRng, randomInt, type Rng } from '../core/rng';
import type { Difficulty, MicrogameDefinition } from './types';

/** Lo que pide la tienda al lanzar un microjuego. */
export interface MicrogameOrder {
  difficulty: Difficulty;
  /** Multiplicador global de tempo. */
  speed: number;
  /** Hora punta: la zona es más baja (ESPECIFICACIONES §3.2). */
  rush: boolean;
  seed: string;
  /** Si no se indica, se sortea con la semilla. */
  variant?: number;
}

export interface MicrogamePlan {
  area: { x: number; y: number; width: number; height: number };
  durationMs: number;
  variant: number;
  rng: Rng;
}

/** Decide zona, duración, variante y azar. Misma petición, mismo plan. */
export function planMicrogame(
  definition: Pick<MicrogameDefinition, 'usesActionButton' | 'baseDurationMs' | 'variants'>,
  { difficulty, speed, rush, seed, variant }: MicrogameOrder,
): MicrogamePlan {
  const areas = rush ? MICROGAME_AREA.rush : MICROGAME_AREA.normal;
  return {
    area: definition.usesActionButton ? areas.withButton : areas.full,
    durationMs: (definition.baseDurationMs * MICROGAME.durationByDifficulty[difficulty]) / speed,
    // Flujos separados: forzar la variante no cambia el resto del azar.
    variant: variant ?? randomInt(createRng(`${seed}/variante`), 0, definition.variants - 1),
    rng: createRng(`${seed}/juego`),
  };
}
