import { randomInt, type Rng } from '../../core/rng';
import type { Point } from '../pointerGame';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Repite!": cuatro culos cantan una melodía y hay que tocarlos en el mismo orden. Sin Phaser ni
 * navegador. Un culo se reconoce por su calzoncillo (`butt`); su sitio en la fila (`place`) puede cambiar.
 */

export const BASE_DURATION_MS = 7000;
export const SINGERS = 4;

export const VARIANTS = [
  /** Nadie se mueve. */
  { swaps: false },
  /** Uno desafina y, antes de repetir, cambia de sitio con otro. */
  { swaps: true },
] as const;

/** `mistakes`: los que se perdonan. */
export const LEVELS = {
  1: { notes: 3, mistakes: 1 },
  2: { notes: 4, mistakes: 1 },
  3: { notes: 5, mistakes: 0 },
};

/** Fracciones de la duración: la espera antes de cantar, cada nota y el cambio de sitio. */
const LEAD = 0.06;
const NOTE = 0.1;
const SWAP = 0.09;
/** Parte de cada nota en la que suena; el resto es silencio, para separarlas. */
const SOUNDING = 0.75;

export type ChoirPhase = 'song' | 'swap' | 'answer';

export interface ChoirOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
  width: number;
}

export function createChoir({ difficulty, variant, durationMs, rng, width }: ChoirOptions) {
  const level = LEVELS[difficulty];
  const { swaps } = VARIANTS[variant]!;
  /** Nunca dos iguales seguidas: no se distinguirían de una nota larga. */
  const song: number[] = [];
  while (song.length < level.notes) {
    const note = randomInt(rng, 0, SINGERS - 1);
    if (note !== song.at(-1)) song.push(note);
  }
  const noteMs = durationMs * NOTE;
  const songFrom = durationMs * LEAD;
  const songTo = songFrom + noteMs * song.length;
  const answerFrom = songTo + (swaps ? durationMs * SWAP : 0);
  // El que se mueve es uno de los que han cantado; si no, daría igual.
  const mover = song[0]!;
  const other = (mover + randomInt(rng, 1, SINGERS - 1)) % SINGERS;

  let elapsedMs = 0;
  let sung = 0;
  let mistakes = 0;
  let touched: { butt: number; right: boolean; atMs: number } | undefined;
  let result: MicrogameResult | undefined;

  const phase = (): ChoirPhase =>
    elapsedMs < songTo ? 'song' : elapsedMs < answerFrom ? 'swap' : 'answer';
  /** Sitio de cada culo; a medias mientras se cambian. */
  const placeOf = (butt: number): number => {
    if (!swaps || (butt !== mover && butt !== other)) return butt;
    const t = Math.min(1, Math.max(0, (elapsedMs - songTo) / (answerFrom - songTo)));
    const eased = t * t * (3 - 2 * t);
    return butt + ((butt === mover ? other : mover) - butt) * eased;
  };

  return {
    song: song as readonly number[],
    maxMistakes: level.mistakes,
    mover: swaps ? mover : undefined,
    placeOf,
    get phase() {
      return phase();
    },
    /** Cuántas notas de la canción han empezado ya. */
    get heard() {
      return Math.min(song.length, Math.max(0, Math.floor((elapsedMs - songFrom) / noteMs) + 1));
    },
    /** Quién está cantando ahora mismo. */
    get singing() {
      const at = (elapsedMs - songFrom) / noteMs;
      if (at < 0 || at >= song.length || at % 1 > SOUNDING) return undefined;
      return song[Math.floor(at)];
    },
    /** Notas ya repetidas. */
    get sung() {
      return sung;
    },
    get mistakes() {
      return mistakes;
    },
    /** El último que se ha tocado, y hace cuánto. */
    get touched() {
      return touched && { ...touched, agoMs: elapsedMs - touched.atMs };
    },
    get result() {
      return result;
    },
    /** Antes de tiempo no cuenta: ni acierta ni castiga. */
    press({ x }: Point) {
      if (result || phase() !== 'answer') return;
      const place = Math.floor((x / width) * SINGERS);
      const butt = [0, 1, 2, 3].find((id) => Math.round(placeOf(id)) === place);
      if (butt === undefined) return;
      const right = butt === song[sung];
      touched = { butt, right, atMs: elapsedMs };
      const timeLeftMs = durationMs - elapsedMs;
      if (right) sung++;
      else mistakes++;
      if (mistakes > level.mistakes) result = { success: false, score: 0, timeLeftMs };
      else if (sung === song.length) {
        const score = Math.round(70 + (30 * timeLeftMs) / durationMs - mistakes * 20);
        result = { success: true, score, timeLeftMs };
      }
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

export type Choir = ReturnType<typeof createChoir>;
