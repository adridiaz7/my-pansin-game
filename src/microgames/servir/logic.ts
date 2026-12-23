import type { Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Sirve!": mientras se mantiene el dedo cae café, y hay que cortar el chorro para que el nivel
 * acabe en la línea. Sin Phaser ni navegador. El nivel va de 0 (taza vacía) a 1 (hasta el borde).
 */

export type CupState = 'idle' | 'pouring' | 'dripping' | 'filled' | 'spilled' | 'timeout';

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** Chorro constante. */
  { cough: false },
  /** La cafetera tose: borbotones flojos y fuertes, alternados. */
  { cough: true },
] as const;

export const BASE_DURATION_MS = 4500;
/** Lo que sigue cayendo café después de soltar. */
export const TAIL_MS = 120;

const TARGET = { min: 0.55, max: 0.85 };
/** Alto de la franja que se da por buena, centrada en la línea. */
const BAND = { 1: 0.18, 2: 0.13, 3: 0.09 };
/** Tazas por milisegundo: llenar hasta la línea cuesta entre 1,3 y 2,2 s. */
const FLOW = 0.4 / 1000;
/** La tos: cada `ms` cambia de flojo a fuerte. La media es el caudal normal. */
const COUGH = { ms: 250, weak: 0.7, strong: 1.3 };
/**
 * La partida normal más corta (dificultad 3 a tempo 1). En las que duran menos, porque la jornada va
 * deprisa, el café cae más rápido en la misma proporción para que siga dando tiempo.
 */
const FULL_MS = 3150;
const SCORE = { edge: 50, center: 100 };
/** Margen para los decimales. */
const EPSILON = 1e-9;

export interface CupOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
}

export interface Cup {
  readonly state: CupState;
  readonly level: number;
  /** La línea marcada: el centro de la franja. */
  readonly target: number;
  readonly bandBottom: number;
  readonly bandTop: number;
  /** Fuerza de la cafetera en este momento (1 = normal), esté cayendo café o no. */
  readonly strength: number;
  /** Cuánto lleva goteando desde que se soltó, de 0 a 1. */
  readonly tail: number;
  /** Nivel en el que quedaría el café si se soltase ahora. */
  readonly predictedLevel: number;
  /** Aparece al cortarse el chorro en la franja, al rebosar o al agotarse el tiempo, y ya no cambia. */
  readonly result: MicrogameResult | undefined;
  press(pointerId: number): void;
  release(pointerId: number): void;
  update(dtMs: number): void;
}

export function createCup({ difficulty, variant, durationMs, rng }: CupOptions): Cup {
  const { cough } = VARIANTS[variant]!;
  const target = TARGET.min + rng.next() * (TARGET.max - TARGET.min);
  const bandBottom = target - BAND[difficulty] / 2;
  const bandTop = target + BAND[difficulty] / 2;
  const tempo = Math.max(1, FULL_MS / durationMs);
  const coughMs = COUGH.ms / tempo;

  let state: CupState = 'idle';
  let level = 0;
  let elapsedMs = 0;
  let tailLeftMs = 0;
  /** El dedo que está sirviendo. */
  let finger: number | undefined;
  let result: MicrogameResult | undefined;

  /** En qué borbotón cae el instante `ms`. */
  const gulp = (ms: number) => Math.floor(ms / coughMs + EPSILON);
  const strengthAt = (ms: number) => (!cough ? 1 : gulp(ms) % 2 === 0 ? COUGH.weak : COUGH.strong);
  /** Hasta cuándo dura la fuerza que hay en `ms`. */
  const nextChange = (ms: number) => (cough ? (gulp(ms) + 1) * coughMs : Infinity);
  const rateAt = (ms: number) => FLOW * tempo * strengthAt(ms);

  /** Café que cae entre dos instantes. */
  function amount(from: number, to: number): number {
    let total = 0;
    for (let ms = from; ms < to - EPSILON;) {
      const end = Math.min(to, nextChange(ms));
      total += rateAt(ms) * (end - ms);
      ms = end;
    }
    return total;
  }

  function finish(next: 'filled' | 'spilled' | 'timeout'): void {
    state = next;
    finger = undefined;
    const timeLeftMs = Math.max(0, durationMs - elapsedMs);
    if (next !== 'filled') {
      result = { success: false, score: 0, timeLeftMs };
      return;
    }
    const offCenter = Math.abs(level - target) / (bandTop - target);
    const score = Math.round(SCORE.center - (SCORE.center - SCORE.edge) * offCenter);
    result = { success: true, score, timeLeftMs };
  }

  return {
    get state() {
      return state;
    },
    get level() {
      return level;
    },
    target,
    bandBottom,
    bandTop,
    get strength() {
      return strengthAt(elapsedMs);
    },
    get tail() {
      return state === 'dripping' ? 1 - tailLeftMs / TAIL_MS : 0;
    },
    get predictedLevel() {
      if (state !== 'pouring' && state !== 'dripping') return level;
      const left = state === 'dripping' ? tailLeftMs : TAIL_MS;
      return level + amount(elapsedMs, elapsedMs + left);
    },
    get result() {
      return result;
    },
    press(pointerId) {
      if (result || finger !== undefined) return;
      finger = pointerId;
      state = 'pouring';
    },
    release(pointerId) {
      if (result || pointerId !== finger) return;
      finger = undefined;
      state = 'dripping';
      tailLeftMs = TAIL_MS;
    },
    update(dtMs) {
      const until = Math.min(elapsedMs + dtMs, durationMs);
      // A tramos de caudal constante, para que el tamaño del `update` no cambie el resultado.
      while (!result && elapsedMs < until - EPSILON) {
        const flowing = state === 'pouring' || state === 'dripping';
        let step = until - elapsedMs;
        if (flowing) {
          step = Math.min(step, nextChange(elapsedMs) - elapsedMs);
          if (state === 'dripping') step = Math.min(step, tailLeftMs);
          const rate = rateAt(elapsedMs);
          if (level + rate * step > bandTop + EPSILON) {
            elapsedMs += (bandTop - level) / rate;
            level = bandTop;
            return finish('spilled');
          }
          level += rate * step;
        }
        elapsedMs += step;
        if (state !== 'dripping') continue;
        tailLeftMs -= step;
        if (tailLeftMs > EPSILON) continue;
        state = 'idle';
        if (level >= bandBottom - EPSILON) finish('filled');
      }
      if (!result && elapsedMs >= durationMs - EPSILON) {
        elapsedMs = durationMs;
        // Quien ha soltado a tiempo no pierde porque aún caigan unas gotas.
        finish(state === 'dripping' && level >= bandBottom - EPSILON ? 'filled' : 'timeout');
      }
    },
  };
}
