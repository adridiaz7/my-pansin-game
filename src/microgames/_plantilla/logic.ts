import type { Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/** Reglas de "¡Dorado!": un pan se tuesta y hay que sacarlo en su punto. Sin Phaser ni navegador. */

export type ToastState = 'raw' | 'golden' | 'burnt';

/** Aspecto y comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** Se tuesta a ritmo constante. */
  { shape: 'sliced', curve: 1 },
  /** Parece que no hace nada y se dora de golpe. */
  { shape: 'baguette', curve: 3 },
] as const;

/** Tiempos como fracción de la duración: valen para cualquier duración y velocidad. */
const GOLDEN_START = { min: 0.4, max: 0.65 };
const GOLDEN_LENGTH = { 1: 0.22, 2: 0.17, 3: 0.13 };
/** Lo que tarda en pasar de dorado a carbón. */
const BURN_LENGTH = 0.15;

const SCORE = { edge: 50, center: 100 };

export interface ToastOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
}

export interface Toast {
  readonly state: ToastState;
  /** Tueste: de 0 (crudo) a 1 (dorado), y de 1 a 2 (carbón). */
  readonly progress: number;
  /** Aparece al sacar el pan o al agotarse el tiempo, y ya no cambia. */
  readonly result: MicrogameResult | undefined;
  update(dtMs: number): void;
  takeOut(): void;
}

export function createToast({ difficulty, variant, durationMs, rng }: ToastOptions): Toast {
  const { curve } = VARIANTS[variant]!;
  const start =
    durationMs * (GOLDEN_START.min + rng.next() * (GOLDEN_START.max - GOLDEN_START.min));
  const end = start + durationMs * GOLDEN_LENGTH[difficulty];
  let elapsedMs = 0;
  let result: MicrogameResult | undefined;

  const state = (): ToastState =>
    elapsedMs < start ? 'raw' : elapsedMs < end ? 'golden' : 'burnt';

  return {
    get state() {
      return state();
    },
    get progress() {
      if (elapsedMs < start) return (elapsedMs / start) ** curve;
      if (elapsedMs < end) return 1;
      return Math.min(2, 1 + (elapsedMs - end) / (durationMs * BURN_LENGTH));
    },
    get result() {
      return result;
    },
    update(dtMs) {
      if (result) return;
      elapsedMs = Math.min(elapsedMs + dtMs, durationMs);
      if (elapsedMs === durationMs) result = { success: false, score: 0, timeLeftMs: 0 };
    },
    takeOut() {
      if (result) return;
      const timeLeftMs = durationMs - elapsedMs;
      if (state() !== 'golden') {
        result = { success: false, score: 0, timeLeftMs };
        return;
      }
      const center = (start + end) / 2;
      const offCenter = Math.abs(elapsedMs - center) / ((end - start) / 2);
      const score = Math.round(SCORE.center - (SCORE.center - SCORE.edge) * offCenter);
      result = { success: true, score, timeLeftMs };
    },
  };
}
