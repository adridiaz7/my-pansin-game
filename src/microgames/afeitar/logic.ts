import type { Rng } from '../../core/rng';
import type { Point } from '../pointerGame';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Afeita!": a un pan le ha salido barba de moho y hay que quitarla frotando, sin pasarle la
 * cuchilla por la boca. Sin Phaser ni navegador; posiciones en píxeles de la zona.
 */

export const BASE_DURATION_MS = 6000;

export const VARIANTS = [
  /** Se queda quieto. */
  { ticklish: false },
  /** Tiene cosquillas: se mueve de lado a lado. */
  { ticklish: true },
] as const;

/** `rub`: píxeles de frote que aguanta cada mechón, más de una pasada. `cuts`: con cuántos cortes se pierde. `sway` y `swayMs`: cuánto y cómo de rápido se mueve el cosquilloso. */
export const LEVELS = {
  1: { tufts: 10, rub: 81, cuts: 4, sway: 26, swayMs: 1700 },
  2: { tufts: 14, rub: 90, cuts: 3, sway: 36, swayMs: 1400 },
  3: { tufts: 18, rub: 100, cuts: 3, sway: 46, swayMs: 1150 },
};

/** Medidas desde el centro de la cara. */
export const FACE = { width: 430, height: 290 };
export const MOUTH = { y: 32, rx: 52, ry: 24 };
/** La barba, en dos tiras alrededor de la boca: la de fuera se lleva la mayor parte. */
const RINGS = [
  { rx: 158, ry: 96, share: 0.6 },
  { rx: 108, ry: 62, share: 0.4 },
] as const;
/** De una patilla a otra por debajo de la boca, en grados. */
const ARC = { from: -18, to: 198 };
export const BLADE = 40;
/** Tras un corte, lo que tarda en poder contar otro. */
const SORE_MS = 500;

export interface Tuft extends Point {
  /** Lo que le queda, de 1 a 0. */
  left: number;
  shaved: boolean;
}

export interface ShaveOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
  width: number;
  height: number;
}

export function createShave(options: ShaveOptions) {
  const { difficulty, variant, durationMs, rng, width, height } = options;
  const level = LEVELS[difficulty];
  const { ticklish } = VARIANTS[variant]!;
  let elapsedMs = 0;
  let cuts = 0;
  let cutAtMs = -Infinity;
  let blade: Point | undefined;
  let result: MicrogameResult | undefined;

  /** En orden: la tira de fuera de ida y la de dentro de vuelta. */
  const tufts: Tuft[] = RINGS.flatMap(({ rx, ry, share }, ring) => {
    const count = Math.round(level.tufts * share);
    return Array.from({ length: count }, (_, i) => {
      const t = i / (count - 1);
      const degrees = ARC.from + (ARC.to - ARC.from) * (ring === 0 ? t : 1 - t);
      const angle = (degrees * Math.PI) / 180;
      const jitter = 1 + (rng.next() - 0.5) * 0.08;
      return {
        x: Math.cos(angle) * rx * jitter,
        y: MOUTH.y + Math.sin(angle) * ry * jitter,
        left: 1,
        shaved: false,
      };
    });
  });

  const face = (): Point => ({
    x: width / 2 + (ticklish ? Math.sin((elapsedMs / level.swayMs) * Math.PI * 2) * level.sway : 0),
    y: height / 2,
  });
  const inMouth = ({ x, y }: Point) => (x / MOUTH.rx) ** 2 + ((y - MOUTH.y) / MOUTH.ry) ** 2 <= 1;

  /** Pasa la cuchilla de un punto a otro; a tramos cortos, para que ir deprisa no se salte nada. */
  const shave = (from: Point, to: Point) => {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const steps = Math.max(1, Math.ceil(length / 10));
    for (let i = 1; i <= steps && !result; i++) {
      const { x, y } = face();
      const at = {
        x: from.x + ((to.x - from.x) * i) / steps - x,
        y: from.y + ((to.y - from.y) * i) / steps - y,
      };
      for (const tuft of tufts) {
        if (tuft.shaved || Math.hypot(tuft.x - at.x, tuft.y - at.y) > BLADE) continue;
        tuft.left -= length / steps / level.rub;
        tuft.shaved = tuft.left <= 0;
      }
      if (inMouth(at) && elapsedMs - cutAtMs >= SORE_MS) {
        cuts++;
        cutAtMs = elapsedMs;
      }
      const timeLeftMs = durationMs - elapsedMs;
      if (cuts >= level.cuts) result = { success: false, score: 0, timeLeftMs };
      else if (tufts.every(({ shaved }) => shaved)) {
        const score = Math.round(70 + (30 * timeLeftMs) / durationMs - cuts * 15);
        result = { success: true, score, timeLeftMs };
      }
    }
  };

  return {
    tufts: tufts as readonly Readonly<Tuft>[],
    maxCuts: level.cuts,
    /** Centro de la cara ahora mismo. */
    get face() {
      return face();
    },
    get cuts() {
      return cuts;
    },
    /** Si tiene cosquillas: por eso no se está quieto. */
    ticklish,
    /** Si aún le escuece el último. */
    get sore() {
      return elapsedMs - cutAtMs < SORE_MS;
    },
    get shaved() {
      return tufts.filter((tuft) => tuft.shaved).length;
    },
    /** La cuchilla, si está apoyada. */
    get blade() {
      return blade;
    },
    get result() {
      return result;
    },
    press(at: Point) {
      if (result) return;
      blade = at;
      shave(at, at);
    },
    drag(at: Point) {
      if (result || !blade) return;
      shave(blade, at);
      blade = at;
    },
    release() {
      blade = undefined;
    },
    update(dtMs: number) {
      if (result) return;
      elapsedMs = Math.min(elapsedMs + dtMs, durationMs);
      if (elapsedMs === durationMs) result = { success: false, score: 0, timeLeftMs: 0 };
    },
  };
}

export type Shave = ReturnType<typeof createShave>;
