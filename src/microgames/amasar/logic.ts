import type { Difficulty, MicrogameResult } from '../types';

/** Reglas de "¡Amasa!": golpear la masa las veces necesarias antes de que se acabe el tiempo. Sin Phaser. */

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** Dócil: lo amasado se queda como está. */
  { rebel: false },
  /** Rebelde: si se para de amasar, se encoge. */
  { rebel: true },
] as const;

export const BASE_DURATION_MS = 4000;

/**
 * `rate`: golpes por segundo que pide, contando toda la duración.
 * `waitMs` y `shrinkPerSec` (golpes perdidos por segundo) solo afectan a la masa rebelde.
 */
const LEVELS = {
  1: { rate: 3, waitMs: 500, shrinkPerSec: 2 },
  2: { rate: 4, waitMs: 400, shrinkPerSec: 3 },
  3: { rate: 4.7, waitMs: 350, shrinkPerSec: 4 },
} as const;

/** Tope de golpes por segundo: con más, deja de ser cómodo con el dedo. */
const MAX_RATE = 5;

const SCORE = { last: 50, instant: 100 };

export interface DoughOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
}

export interface Dough {
  /** Golpes necesarios. */
  readonly goal: number;
  /** Cuánta forma tiene: de 0 (pegote) a 1 (terminada). */
  readonly amount: number;
  /** Golpes dados; solo crece. */
  readonly presses: number;
  /** Tiempo desde el último golpe (o desde el principio). */
  readonly idleMs: number;
  /** true mientras la masa rebelde está perdiendo forma. */
  readonly shrinking: boolean;
  /** Aparece al terminar la masa o al agotarse el tiempo, y ya no cambia. */
  readonly result: MicrogameResult | undefined;
  update(dtMs: number): void;
  /** Un golpe. Solo cuentan los golpes: mantener pulsado no hace nada. */
  press(): void;
}

export function createDough({ difficulty, variant, durationMs }: DoughOptions): Dough {
  const { rebel } = VARIANTS[variant]!;
  const { rate, waitMs, shrinkPerSec } = LEVELS[difficulty];
  const seconds = durationMs / 1000;
  const goal = Math.max(1, Math.min(Math.round(rate * seconds), Math.floor(MAX_RATE * seconds)));

  /** En golpes; con decimales cuando la masa encoge. */
  let shape = 0;
  let presses = 0;
  let elapsedMs = 0;
  let idleMs = 0;
  let shrinking = false;
  let result: MicrogameResult | undefined;

  return {
    goal,
    get amount() {
      return shape / goal;
    },
    get presses() {
      return presses;
    },
    get idleMs() {
      return idleMs;
    },
    get shrinking() {
      return shrinking;
    },
    get result() {
      return result;
    },
    update(dtMs) {
      if (result) return;
      // Solo encoge la parte del fotograma que pasa de la espera.
      const excessMs = Math.max(0, idleMs + dtMs - Math.max(idleMs, waitMs));
      idleMs += dtMs;
      if (rebel) {
        shape = Math.max(0, shape - (excessMs * shrinkPerSec) / 1000);
        shrinking = excessMs > 0 && shape > 0;
      }
      elapsedMs = Math.min(elapsedMs + dtMs, durationMs);
      if (elapsedMs === durationMs) {
        shrinking = false;
        result = { success: false, score: 0, timeLeftMs: 0 };
      }
    },
    press() {
      if (result) return;
      presses++;
      idleMs = 0;
      shrinking = false;
      shape = Math.min(goal, shape + 1);
      if (shape < goal) return;
      const timeLeftMs = durationMs - elapsedMs;
      const score = Math.round(
        SCORE.last + (SCORE.instant - SCORE.last) * (timeLeftMs / durationMs),
      );
      result = { success: true, score, timeLeftMs };
    },
  };
}
