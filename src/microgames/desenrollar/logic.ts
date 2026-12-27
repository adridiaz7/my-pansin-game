import type { Difficulty, MicrogameResult } from '../types';
import type { Point } from '../pointerGame';

/**
 * Reglas de "¡Desenrolla!": se gira el rollo en círculos, en el sentido que sea, hasta sacar el papel. Si se
 * va demasiado deprisa se tensa, y tensado del todo se rompe. Sin Phaser ni navegador.
 */

export const BASE_DURATION_MS = 6000;

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** Papel del bueno. */
  { limit: 1, turns: 0 },
  /** De una capa: hay que ir más despacio, y a cambio sale antes. */
  { limit: 0.75, turns: -1 },
] as const;

/** `limit`: vueltas por segundo que aguanta. `ripMs`: lo que tarda en romperse yendo un 50 % pasado. */
export const LEVELS = {
  1: { turns: 4, limit: 2.4, ripMs: 500 },
  2: { turns: 5, limit: 2.2, ripMs: 420 },
  3: { turns: 5.5, limit: 2, ripMs: 340 },
};

/** Tan cerca del centro, el ángulo del dedo no dice nada. */
const DEAD_RADIUS = 24;
/** Lo que se promedia la velocidad: los eventos del dedo llegan a trompicones. */
const SMOOTH_MS = 80;
/** Lo que tarda en destensarse del todo. */
const RELAX_MS = 450;
const TURN = Math.PI * 2;

export interface RollOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  width: number;
  height: number;
}

export function createRoll({ difficulty, variant, durationMs, width, height }: RollOptions) {
  const level = LEVELS[difficulty];
  const { limit, turns } = VARIANTS[variant]!;
  const goal = level.turns + turns;
  const maxRate = level.limit * limit;
  const center: Point = { x: width * 0.36, y: height / 2 };
  let elapsedMs = 0;
  let lastAngle: number | undefined;
  /** Lo girado desde el último fotograma, en vueltas y con signo. */
  let pending = 0;
  let turned = 0;
  let rate = 0;
  let strain = 0;
  let result: MicrogameResult | undefined;

  const angleOf = ({ x, y }: Point) =>
    Math.hypot(x - center.x, y - center.y) < DEAD_RADIUS
      ? undefined
      : Math.atan2(y - center.y, x - center.x);

  return {
    center,
    goal,
    /** Vueltas por segundo a partir de las que se tensa. */
    maxRate,
    /** Vueltas dadas, con signo: el dibujo gira con ellas. */
    get turned() {
      return turned;
    },
    /** Papel sacado, de 0 a 1. */
    get progress() {
      return Math.min(1, Math.abs(turned) / goal);
    },
    /** De 0 a 1; en 1 se rompe. */
    get strain() {
      return strain;
    },
    get ripped() {
      return strain >= 1;
    },
    get result() {
      return result;
    },
    press(at: Point) {
      lastAngle = angleOf(at);
    },
    drag(at: Point) {
      const angle = angleOf(at);
      if (angle !== undefined && lastAngle !== undefined) {
        // El camino corto: de 179° a -179° hay dos grados, no una vuelta.
        const delta = angle - lastAngle;
        pending += (delta - TURN * Math.round(delta / TURN)) / TURN;
      }
      lastAngle = angle;
    },
    release() {
      lastAngle = undefined;
    },
    update(dtMs: number) {
      if (result || dtMs <= 0) return;
      elapsedMs = Math.min(elapsedMs + dtMs, durationMs);
      const now = (Math.abs(pending) * 1000) / dtMs;
      turned += pending;
      pending = 0;
      rate += (now - rate) * Math.min(1, dtMs / SMOOTH_MS);
      const excess = rate / maxRate - 1;
      strain =
        excess > 0
          ? Math.min(1, strain + (dtMs / level.ripMs) * (0.5 + excess))
          : Math.max(0, strain - dtMs / RELAX_MS);
      const timeLeftMs = durationMs - elapsedMs;
      if (Math.abs(turned) >= goal) {
        const score = Math.round(60 + (40 * timeLeftMs) / durationMs);
        result = { success: true, score, timeLeftMs };
      } else if (strain >= 1 || timeLeftMs === 0) {
        result = { success: false, score: 0, timeLeftMs };
      }
    },
  };
}

export type Roll = ReturnType<typeof createRoll>;
