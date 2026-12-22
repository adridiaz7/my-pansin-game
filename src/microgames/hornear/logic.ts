import { randomInt, type Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "Hornear": un horno con varias bocas y en cada una una pieza que se tuesta a su ritmo. Hay que
 * sacar todas doradas, sin que se queme ninguna. Sin Phaser ni navegador.
 */

export type PieceState = 'raw' | 'golden' | 'burnt' | 'out';
export type FlareState = 'none' | 'warning' | 'burning';

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** Tueste constante. */
  { smoke: false, flare: false },
  /** Nubes de humo que tapan una boca. */
  { smoke: true, flare: false },
  /** Un fogonazo adelanta el punto de una pieza. */
  { smoke: false, flare: true },
] as const;

export const BASE_DURATION_MS = 4500;
/** Mientras una pieza cruda protesta, otro toque en ella no cuenta: un doble clic es un solo error. */
export const PROTEST_MS = 300;

/**
 * `golden`: cuánto dura el dorado, y `gap`: separación entre el dorado de una pieza y el de la siguiente
 * (los dos como fracción de la duración). `mistakes`: toques en crudo perdonados.
 */
const LEVELS = {
  1: { pieces: 2, golden: 0.24, gap: { min: 0.2, max: 0.3 }, mistakes: 1, smokeMs: 600, flares: 1 },
  2: {
    pieces: 3,
    golden: 0.2,
    gap: { min: 0.14, max: 0.19 },
    mistakes: 1,
    smokeMs: 700,
    flares: 1,
  },
  3: {
    pieces: 3,
    golden: 0.17,
    gap: { min: 0.14, max: 0.19 },
    mistakes: 0,
    smokeMs: 800,
    flares: 2,
  },
} as const;

/** Cuándo se dora la primera pieza, como fracción de la duración. */
const FIRST = { min: 0.28, max: 0.36 };
/** El dorado nunca dura menos, por deprisa que vaya la jornada. */
const MIN_GOLDEN_MS = 350;
/** El humo se va, como tarde, a esta altura del dorado: nunca pasa de la mitad. */
const SMOKE_END = { min: 0.1, max: 0.45 };
/**
 * `advance`: cuánto se adelanta el dorado, como fracción de la duración. `warnMs`: aviso antes de acelerar.
 * `leadMs`: lo que va desde que acelera hasta el nuevo punto. Los ms valen para partidas de `fullMs` o más
 * (todas las de speed 1); en las más cortas se reducen en proporción, para que quepan antes del dorado.
 */
const FLARE = {
  advance: 0.12,
  warnMs: 300,
  leadMs: { min: 150, max: 450 },
  fullMs: BASE_DURATION_MS * 0.7,
};
const SCORE = { edge: 50, center: 100, mistake: 20 };

export interface OvenOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
}

export interface Piece {
  readonly state: PieceState;
  /** Tueste: de 0 (cruda) a 1 (dorada); durante el dorado sube hasta 1,3; 2 es carbón. */
  readonly progress: number;
  /** true mientras el humo tapa su boca. */
  readonly smoked: boolean;
  readonly flare: FlareState;
  /** Tiempo desde el último toque en crudo; infinito si no lo ha habido. */
  readonly complaintMs: number;
}

export interface Oven {
  readonly pieces: readonly Piece[];
  readonly mistakes: number;
  readonly maxMistakes: number;
  readonly elapsedMs: number;
  /** Aparece al sacar la última, al quemarse una o al equivocarse de más, y ya no cambia. */
  readonly result: MicrogameResult | undefined;
  update(dtMs: number): void;
  /** Saca la pieza de una boca. */
  takeOut(index: number): void;
}

interface Plan {
  start: number;
  /** Fogonazo: a partir de `atMs` avisa; `plannedStart` es el punto que tenía antes. */
  flare?: { atMs: number; plannedStart: number };
  smoke?: { from: number; to: number };
  outAtMs?: number;
  outProgress: number;
  complainedAtMs?: number;
}

export function createOven({ difficulty, variant, durationMs, rng }: OvenOptions): Oven {
  const level = LEVELS[difficulty];
  const { smoke, flare } = VARIANTS[variant]!;
  const goldenMs = Math.max(MIN_GOLDEN_MS, durationMs * level.golden);
  const between = ({ min, max }: { min: number; max: number }) => min + rng.next() * (max - min);

  const flareScale = Math.min(1, durationMs / FLARE.fullMs);
  const warnMs = FLARE.warnMs * flareScale;

  // Primero el horario, igual en todas las variantes con la misma semilla; después, los extras.
  const starts = [durationMs * between(FIRST)];
  while (starts.length < level.pieces) {
    starts.push(starts.at(-1)! + durationMs * between(level.gap));
  }
  const plans: Plan[] = shuffle(starts, rng).map((start) => ({ start, outProgress: 0 }));

  if (flare) {
    const indexes = shuffle(
      plans.map((_, i) => i),
      rng,
    ).slice(0, level.flares);
    for (const i of indexes) {
      const plan = plans[i]!;
      const plannedStart = plan.start;
      plan.start -= durationMs * FLARE.advance;
      const atMs = Math.max(1, plan.start - warnMs - between(FLARE.leadMs) * flareScale);
      plan.flare = { atMs, plannedStart };
    }
  }
  if (smoke) {
    for (const plan of plans) {
      const to = plan.start + goldenMs * between(SMOKE_END);
      plan.smoke = { from: Math.max(0, to - level.smokeMs), to };
    }
  }

  let elapsedMs = 0;
  let mistakes = 0;
  const scores: number[] = [];
  let result: MicrogameResult | undefined;

  const stateOf = ({ start, outAtMs }: Plan): PieceState => {
    if (outAtMs !== undefined) return 'out';
    if (elapsedMs < start) return 'raw';
    return elapsedMs < start + goldenMs ? 'golden' : 'burnt';
  };

  const rawProgress = ({ start, flare: fire }: Plan): number => {
    if (!fire) return elapsedMs / start;
    const boostAtMs = fire.atMs + warnMs;
    if (elapsedMs < boostAtMs) return elapsedMs / fire.plannedStart;
    // Acelera desde donde iba, sin saltos.
    const from = boostAtMs / fire.plannedStart;
    return from + ((1 - from) * (elapsedMs - boostAtMs)) / (start - boostAtMs);
  };

  const progressOf = (plan: Plan): number => {
    const state = stateOf(plan);
    if (state === 'out') return plan.outProgress;
    if (state === 'raw') return rawProgress(plan);
    if (state === 'golden') return 1 + (0.3 * (elapsedMs - plan.start)) / goldenMs;
    return 2;
  };

  const flareOf = ({ flare: fire }: Plan): FlareState => {
    if (!fire || elapsedMs < fire.atMs) return 'none';
    return elapsedMs < fire.atMs + warnMs ? 'warning' : 'burning';
  };

  const pieces: Piece[] = plans.map((plan) => ({
    get state() {
      return stateOf(plan);
    },
    get progress() {
      return progressOf(plan);
    },
    get smoked() {
      const cloud = plan.smoke;
      return cloud !== undefined && elapsedMs >= cloud.from && elapsedMs < cloud.to;
    },
    get flare() {
      return flareOf(plan);
    },
    get complaintMs() {
      return plan.complainedAtMs === undefined ? Infinity : elapsedMs - plan.complainedAtMs;
    },
  }));

  const lose = () => {
    result = { success: false, score: 0, timeLeftMs: durationMs - elapsedMs };
  };

  return {
    pieces,
    maxMistakes: level.mistakes,
    get mistakes() {
      return mistakes;
    },
    get elapsedMs() {
      return elapsedMs;
    },
    get result() {
      return result;
    },
    update(dtMs) {
      if (result) return;
      elapsedMs = Math.min(elapsedMs + dtMs, durationMs);
      // A speed muy alta, el dorado mínimo puede acabar después de la duración: el tiempo manda.
      const timeUp = elapsedMs === durationMs;
      if (timeUp || plans.some((plan) => stateOf(plan) === 'burnt')) lose();
    },
    takeOut(index) {
      const plan = plans[index];
      if (result || !plan) return;
      const state = stateOf(plan);
      if (state === 'raw') {
        // El toque ignorado no reinicia la protesta: tocar sin parar sigue perdiendo.
        if (plan.complainedAtMs !== undefined && elapsedMs - plan.complainedAtMs < PROTEST_MS)
          return;
        plan.complainedAtMs = elapsedMs;
        mistakes++;
        if (mistakes > level.mistakes) lose();
        return;
      }
      if (state !== 'golden') return;
      const offCenter = Math.abs(elapsedMs - plan.start - goldenMs / 2) / (goldenMs / 2);
      scores.push(SCORE.center - (SCORE.center - SCORE.edge) * offCenter);
      plan.outProgress = progressOf(plan);
      plan.outAtMs = elapsedMs;
      if (scores.length < plans.length) return;
      const average = scores.reduce((sum, score) => sum + score, 0) / scores.length;
      result = {
        success: true,
        score: Math.max(0, Math.round(average - mistakes * SCORE.mistake)),
        timeLeftMs: durationMs - elapsedMs,
      };
    },
  };
}

/** Copia desordenada (Fisher-Yates). */
function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(rng, 0, i);
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}
