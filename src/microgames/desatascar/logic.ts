import { randomInt, type Rng } from '../../core/rng';
import type { Point } from '../pointerGame';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Desatasca!": bombear arriba y abajo. Cada bombeo saca un poco el atasco y, si se para, se vuelve a
 * hundir. Sin Phaser ni navegador.
 */

export const BASE_DURATION_MS = 6000;

export const VARIANTS = [
  /** Un atasco normal. */
  { dwarf: false },
  /** Es un enano, y se agarra: a ratos se hunde de golpe. */
  { dwarf: true },
] as const;

/** `pumps`: los bombeos que harían falta sin parar. `sinkPerSec`: lo que se hunde solo. `tug`: lo que se hunde el enano. */
export const LEVELS = {
  1: { pumps: 6, sinkPerSec: 0.05, tug: 0.1 },
  2: { pumps: 7, sinkPerSec: 0.06, tug: 0.12 },
  3: { pumps: 8, sinkPerSec: 0.08, tug: 0.14 },
} as const;

/** Lo que hay que bajar, y volver a subir, para que cuente como un bombeo. */
export const STROKE = 45;
/** Entre tirón y tirón. */
const TUG_EVERY = { min: 1100, max: 1700 };
/** La partida normal más corta (nivel 3). Con el ritmo alto dura menos, y cada bombeo saca más. */
const FULL_MS = 5400;

export interface PlungerOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
}

export function createPlunger({ difficulty, variant, durationMs, rng }: PlungerOptions) {
  const level = LEVELS[difficulty];
  const { dwarf } = VARIANTS[variant]!;
  const tempo = Math.max(1, FULL_MS / durationMs);
  const nextTug = () => randomInt(rng, TUG_EVERY.min, TUG_EVERY.max) / tempo;
  let elapsedMs = 0;
  let progress = 0;
  let pumps = 0;
  let tugs = 0;
  let tugAtMs = nextTug();
  /** El extremo del recorrido desde el que se mide: el más alto al bajar, el más bajo al subir. */
  let turnY: number | undefined;
  let goingDown = true;
  /** Cuánto está hundido el desatascador, de 0 a 1. */
  let depth = 0;
  let result: MicrogameResult | undefined;

  const pump = () => {
    pumps++;
    progress = Math.min(1, progress + tempo / level.pumps);
    if (progress < 1) return;
    const timeLeftMs = durationMs - elapsedMs;
    result = {
      success: true,
      score: Math.round(60 + (40 * timeLeftMs) / durationMs),
      timeLeftMs,
    };
  };

  return {
    dwarf,
    /** Lo que asoma el atasco, de 0 a 1. */
    get progress() {
      return progress;
    },
    get pumps() {
      return pumps;
    },
    get tugs() {
      return tugs;
    },
    get depth() {
      return depth;
    },
    /** Hacia dónde toca mover ahora. */
    get goingDown() {
      return goingDown;
    },
    get held() {
      return turnY !== undefined;
    },
    get result() {
      return result;
    },
    press({ y }: Point) {
      turnY = y;
      goingDown = true;
      depth = 0;
    },
    drag({ y }: Point) {
      if (result || turnY === undefined) return;
      if (goingDown) {
        turnY = Math.min(turnY, y);
        depth = Math.min(1, (y - turnY) / STROKE);
        if (y - turnY < STROKE) return;
        goingDown = false;
        turnY = y;
      } else {
        turnY = Math.max(turnY, y);
        depth = Math.max(0, 1 - (turnY - y) / STROKE);
        if (turnY - y < STROKE) return;
        goingDown = true;
        turnY = y;
        // El atasco sale al tirar hacia arriba.
        pump();
      }
    },
    release() {
      turnY = undefined;
      goingDown = true;
      depth = 0;
    },
    update(dtMs: number) {
      if (result) return;
      elapsedMs = Math.min(elapsedMs + dtMs, durationMs);
      progress = Math.max(0, progress - (level.sinkPerSec * tempo * dtMs) / 1000);
      if (dwarf && elapsedMs >= tugAtMs) {
        tugAtMs = elapsedMs + nextTug();
        // Si no asoma, no tiene de qué tirar.
        if (progress > 0) {
          tugs++;
          progress = Math.max(0, progress - level.tug);
        }
      }
      if (elapsedMs === durationMs) result = { success: false, score: 0, timeLeftMs: 0 };
    },
  };
}

export type Plunger = ReturnType<typeof createPlunger>;
