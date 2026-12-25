/**
 * El jefe del día (GDD §6.3): pide un objeto enorme por trozos y se lo va comiendo mientras se construye.
 * Aquí no hay alcaldes ni estatuas: otro jefe es cambiar los números, el dibujo y las frases. Tampoco
 * sabe de pantallas; el tiempo solo pasa cuando se lo dicen, así que un plano grande lo para sin más.
 */
import { BOSS } from '../config';
import type { EventBus } from './events';
import { RECIPES, type ProductId, type RecipeStep } from './recipes';
import { pick, type Rng } from './rng';

export interface BossRules {
  pieces: number;
  durationMs: number;
  biteEveryMs: number;
  graceMs: number;
  reward: number;
}

export interface BossResult {
  readonly completed: boolean;
  /** Los que quedan en pie. */
  readonly pieces: number;
  readonly total: number;
  readonly eaten: number;
  readonly coins: number;
  readonly leftMs: number;
}

export interface BossEvents {
  pieceAdded: { pieces: number };
  /** `hunger`, porque tocaba; `failure`, por un paso fallado. */
  pieceEaten: { pieces: number; reason: 'hunger' | 'failure' };
  bossEnded: BossResult;
}

export interface BossAttempt {
  readonly id: number;
  readonly product: ProductId;
  readonly step: RecipeStep;
}

/** Lo que la tienda necesita saber de la pelea, sea cual sea el juego del jefe. */
export interface BossFight {
  readonly pieces: number;
  readonly total: number;
  readonly leftMs: number;
  /** `null` hasta que se acaba. */
  readonly result: BossResult | null;
  advance(dtMs: number): void;
}

export interface Boss extends BossFight {
  /** Posición en la receta del producto actual, desde 0. */
  readonly stepIndex: number;
  readonly attempt: BossAttempt | null;
  /** `null` si ya hay un paso en juego o se ha acabado. */
  startStep(): BossAttempt | null;
  /** `false` si el tique ya no vale. */
  resolveStep(attemptId: number, success: boolean): boolean;
}

export interface BossOptions {
  bus: EventBus<BossEvents>;
  rng: Rng;
  products: readonly ProductId[];
  rules?: BossRules;
}

export function createBoss({ bus, rng, products, rules = BOSS }: BossOptions): Boss {
  if (products.length === 0) throw new RangeError('El jefe necesita algún producto que pedir');
  const { pieces: total, durationMs, biteEveryMs, graceMs, reward } = rules;
  let pieces = 0;
  let eaten = 0;
  let leftMs = durationMs;
  let biteInMs = biteEveryMs;
  let attempt: BossAttempt | null = null;
  let nextId = 1;
  let result: BossResult | null = null;

  // Una bolsa: no repite producto hasta que han salido todos.
  let bag: ProductId[] = [];
  const nextProduct = () => {
    if (bag.length === 0) bag = [...products];
    const product = pick(rng, bag);
    bag.splice(bag.indexOf(product), 1);
    return product;
  };
  let product = nextProduct();
  let stepIndex = 0;

  const end = () => {
    attempt = null;
    const coins = Math.round((reward * pieces) / total);
    result = { completed: pieces === total, pieces, total, eaten, coins, leftMs };
    bus.emit('bossEnded', result);
  };

  const bite = (reason: 'hunger' | 'failure') => {
    if (pieces === 0) return;
    pieces--;
    eaten++;
    bus.emit('pieceEaten', { pieces, reason });
  };

  return {
    get pieces() {
      return pieces;
    },
    total,
    get leftMs() {
      return leftMs;
    },
    get stepIndex() {
      return stepIndex;
    },
    get attempt() {
      return attempt;
    },
    get result() {
      return result;
    },
    advance(dtMs) {
      if (!Number.isFinite(dtMs) || dtMs <= 0) return;
      // De suceso en suceso: un salto grande da lo mismo que muchos fotogramas.
      for (let restMs = dtMs; restMs > 0 && !result;) {
        const ms = Math.min(restMs, biteInMs, leftMs);
        restMs -= ms;
        leftMs -= ms;
        biteInMs -= ms;
        // En un empate manda el reloj: el último trozo no se pierde en el último instante.
        if (leftMs <= 0) end();
        else if (biteInMs <= 0) {
          biteInMs = biteEveryMs;
          bite('hunger');
        }
      }
    },
    startStep() {
      if (result || attempt) return null;
      attempt = { id: nextId++, product, step: RECIPES[product][stepIndex]! };
      return attempt;
    },
    resolveStep(attemptId, success) {
      if (attempt?.id !== attemptId) return false;
      attempt = null;
      if (!success) {
        bite('failure');
        return true;
      }
      stepIndex++;
      if (stepIndex === RECIPES[product].length) {
        product = nextProduct();
        stepIndex = 0;
      }
      pieces++;
      biteInMs = Math.max(biteInMs, graceMs);
      bus.emit('pieceAdded', { pieces });
      if (pieces === total) end();
      return true;
    },
  };
}
