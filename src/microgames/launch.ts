import { MICROGAME, MICROGAME_AREA, type MicrogameZone } from '../config';
import type { ProductId } from '../core/recipes';
import { createRng, randomInt, type Rng } from '../core/rng';
import { FULL_VIEW, type Rect, type View } from '../ui/coords';
import type { Difficulty, IncidentDefinition, StepDefinition } from './types';

/** Lo que pide la tienda al lanzar un microjuego. */
export interface MicrogameOrder {
  /** Lo que ha pedido el cliente. A un imprevisto le da igual. */
  product?: ProductId;
  difficulty: Difficulty;
  /** Multiplicador global de tempo. */
  speed: number;
  /** Dónde se juega: la tienda, la hora punta (más baja) o el jefe (más estrecha). */
  zone: MicrogameZone;
  seed: string;
  /** Si no se indica, se sortea con la semilla. */
  variant?: number;
}

type PlanFields =
  | 'kind'
  | 'id'
  | 'usesActionButton'
  | 'needsFullWidth'
  | 'baseDurationMs'
  | 'maxSpeed'
  | 'variants';

export interface MicrogamePlan {
  /** La zona que ve el microjuego, en las medidas de su dibujo. */
  area: Rect;
  /** Dónde se ve esa zona en la pantalla. Es la misma, salvo si se encoge. */
  zone: Rect;
  view: View;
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
  { product, difficulty, speed, zone, seed, variant }: MicrogameOrder,
): MicrogamePlan {
  if (definition.kind === 'step' && (!product || !definition.products.includes(product))) {
    throw new Error(`El microjuego "${definition.id}" no sabe preparar "${product}"`);
  }
  return {
    ...placeIn(zone, definition),
    durationMs:
      (definition.baseDurationMs * MICROGAME.durationByDifficulty[difficulty]) /
      Math.min(speed, definition.maxSpeed ?? Infinity),
    // Flujos separados: forzar la variante no cambia el resto del azar.
    variant: variant ?? randomInt(createRng(`${seed}/variante`), 0, definition.variants - 1),
    rng: createRng(`${seed}/juego`),
  };
}

function placeIn(
  zone: MicrogameZone,
  { usesActionButton, needsFullWidth }: Pick<StepDefinition, 'usesActionButton' | 'needsFullWidth'>,
): Pick<MicrogamePlan, 'area' | 'zone' | 'view'> {
  const size = usesActionButton ? 'withButton' : 'full';
  const target = MICROGAME_AREA[zone][size];
  const narrow = zone === 'boss' || zone === 'infinite';
  if (!narrow || !needsFullWidth) return { area: target, zone: target, view: FULL_VIEW };
  const area = MICROGAME_AREA.normal[size];
  const scale = Math.min(1, target.width / area.width, target.height / area.height);
  const [width, height] = [area.width * scale, area.height * scale];
  const seen = {
    x: target.x + (target.width - width) / 2,
    y: target.y + (target.height - height) / 2,
    width,
    height,
  };
  return { area, zone: seen, view: { scale, world: area, screen: seen } };
}
