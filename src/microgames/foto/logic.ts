import { pick, randomInt, type Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Foto!": tres clientes posan mal casi todo el rato y hay que disparar cuando salen bien los tres
 * a la vez. Sin Phaser ni navegador.
 */

export const BASE_DURATION_MS = 7000;
export const SITTERS = 3;

export const VARIANTS = [
  /** Solo los tres. */
  { intruder: false },
  /** Pansin se cuela por detrás sin pantalones, a veces justo cuando los demás posan bien. */
  { intruder: true },
] as const;

/** `windows`: ocasiones buenas. `open`: lo que dura cada una, en parte de la duración. `film`: disparos. */
export const LEVELS = {
  1: { windows: 3, open: 0.15, film: 3 },
  2: { windows: 3, open: 0.12, film: 3 },
  3: { windows: 2, open: 0.1, film: 2 },
};

/** `ok`: mira y sonríe. */
export type Pose = 'ok' | 'distracted' | 'angry' | 'fart';
const BAD: readonly Pose[] = ['distracted', 'angry', 'fart'];

export interface Moment {
  fromMs: number;
  toMs: number;
  poses: readonly Pose[];
  intruder: boolean;
}

/** Lo que dura cada mala pose, en parte de la duración. */
const SLOT = 0.07;
/** A partir de aquí ya no se abre ninguna ocasión: no daría tiempo a verla. */
const LAST = 0.94;
/** El flash: hasta que pasa no se puede volver a disparar. */
export const FLASH_MS = 350;

export interface PhotoOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
}

export function createPhoto({ difficulty, variant, durationMs, rng }: PhotoOptions) {
  const level = LEVELS[difficulty];
  const { intruder } = VARIANTS[variant]!;
  const moments = plan();
  let elapsedMs = 0;
  let shots = 0;
  let shotAtMs = -Infinity;
  let result: MicrogameResult | undefined;

  /** Alterna ratos malos y ocasiones buenas; cada ocasión cae en su parte del tiempo. */
  function plan(): Moment[] {
    const list: Moment[] = [];
    const cycle = (durationMs * LAST) / level.windows;
    const openMs = durationMs * level.open;
    const spoil = (toMs: number) => {
      const fromMs = list.at(-1)?.toMs ?? 0;
      const first = list.length === 0 ? 0 : 1;
      // El primer rato tiene al menos dos poses: así Pansin se cuela siempre, como mínimo una vez.
      const count = Math.max(2 - first, Math.round((toMs - fromMs) / (durationMs * SLOT)));
      // Una trampa por rato malo, nunca pegada a la ocasión buena: se confundirían.
      const decoy = intruder && count >= first + 2 ? randomInt(rng, first, count - 2) : -1;
      for (let i = 0; i < count; i++) {
        const spoiler = randomInt(rng, 0, SITTERS - 1);
        const poses = Array.from({ length: SITTERS }, (_, sitter): Pose => {
          const bad = i !== decoy && (sitter === spoiler || rng.next() < 0.35);
          return bad ? pick(rng, BAD) : 'ok';
        });
        list.push({
          fromMs: fromMs + ((toMs - fromMs) * i) / count,
          toMs: fromMs + ((toMs - fromMs) * (i + 1)) / count,
          poses,
          intruder: i === decoy,
        });
      }
    };
    for (let i = 0; i < level.windows; i++) {
      const slack = cycle - openMs;
      const fromMs = cycle * i + slack * (0.65 + rng.next() * 0.35);
      spoil(fromMs);
      const poses = Array.from({ length: SITTERS }, (): Pose => 'ok');
      list.push({ fromMs, toMs: fromMs + openMs, poses, intruder: false });
    }
    spoil(durationMs);
    return list;
  }

  const now = () => moments.find(({ toMs }) => elapsedMs < toMs) ?? moments.at(-1)!;
  const isGood = ({ poses, intruder }: Moment) => !intruder && poses.every((pose) => pose === 'ok');

  return {
    moments: moments as readonly Moment[],
    get now() {
      return now();
    },
    /** Si ahora saldría bien. */
    get good() {
      return isGood(now());
    },
    /** Lo que lleva así, en milisegundos. */
    get heldMs() {
      return elapsedMs - now().fromMs;
    },
    get filmLeft() {
      return level.film - shots;
    },
    get shots() {
      return shots;
    },
    /** De 1 (acaba de disparar) a 0. */
    get flash() {
      return Math.max(0, 1 - (elapsedMs - shotAtMs) / FLASH_MS);
    },
    get result() {
      return result;
    },
    press() {
      if (result || elapsedMs - shotAtMs < FLASH_MS) return;
      shots++;
      shotAtMs = elapsedMs;
      const timeLeftMs = durationMs - elapsedMs;
      if (isGood(now())) {
        const score = Math.round(70 + (30 * timeLeftMs) / durationMs - (shots - 1) * 15);
        result = { success: true, score, timeLeftMs };
      } else if (shots === level.film) result = { success: false, score: 0, timeLeftMs };
    },
    drag() {},
    release() {},
    update(dtMs: number) {
      if (result) return;
      elapsedMs = Math.min(elapsedMs + dtMs, durationMs);
      if (elapsedMs === durationMs) result = { success: false, score: 0, timeLeftMs: 0 };
    },
  };
}

export type Photo = ReturnType<typeof createPhoto>;
