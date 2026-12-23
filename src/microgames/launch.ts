import { MICROGAME, MICROGAME_AREA } from '../config';
import type { ProductId } from '../core/recipes';
import { createRng, randomInt, type Rng } from '../core/rng';
import type { Difficulty, IncidentDefinition, StepDefinition } from './types';

/** Lo que pide la tienda al lanzar un microjuego. */
export interface MicrogameOrder {
  /** Lo que ha pedido el cliente. A un imprevisto le da igual. */
  product?: ProductId;
  difficulty: Difficulty;
  /** Multiplicador global de tempo. */
  speed: number;
  /** Hora punta: la zona es más baja (ESPECIFICACIONES §3.2). */
  rush: boolean;
  seed: string;
  /** Si no se indica, se sortea con la semilla. */
  variant?: number;
}

type PlanFields = 'kind' | 'id' | 'usesActionButton' | 'baseDurationMs' | 'variants';

export interface MicrogamePlan {
  area: { x: number; y: number; width: number; height: number };
  durationMs: number;
  variant: number;
  rng: Rng;
}

/**
 * Decide zona, duración, variante y azar. Misma petición, mismo plan. Lanza un error si el microjuego
 * es un paso y no sabe preparar el producto: es un fallo de programación, no del jugador.
 */
export function planMicrogame(
  definition: Pick<StepDefinition, PlanFields | 'products'> | Pick<IncidentDefinition, PlanFields>,
  { product, difficulty, speed, rush, seed, variant }: MicrogameOrder,
): MicrogamePlan {
  if (definition.kind === 'step' && (!product || !definition.products.includes(product))) {
    throw new Error(`El microjuego "${definition.id}" no sabe preparar "${product}"`);
  }
  const areas = rush ? MICROGAME_AREA.rush : MICROGAME_AREA.normal;
  return {
    area: definition.usesActionButton ? areas.withButton : areas.full,
    durationMs: (definition.baseDurationMs * MICROGAME.durationByDifficulty[difficulty]) / speed,
    // Flujos separados: forzar la variante no cambia el resto del azar.
    variant: variant ?? randomInt(createRng(`${seed}/variante`), 0, definition.variants - 1),
    rng: createRng(`${seed}/juego`),
  };
}
