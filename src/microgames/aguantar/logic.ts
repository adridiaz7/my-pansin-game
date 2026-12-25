import type { Rng } from '../../core/rng';
import type { Difficulty, MicrogameResult } from '../types';

/**
 * Reglas de "¡Aguanta!": Pansin empuja la puerta del baño desde dentro y hay que cerrarla a empujones.
 * La apertura va de 0 (cerrada) a 1 (de par en par). Sin Phaser ni navegador.
 */

/** Comportamiento de cada variante; `ctx.variant` es la posición en la lista. */
export const VARIANTS = [
  /** Empuje constante. */
  { lunges: false },
  /** Embestidas: empuja más flojo y, cada poco, da un arreón anunciado. */
  { lunges: true },
] as const;

export const BASE_DURATION_MS = 5000;

const START_APERTURE = 0.5;

/**
 * `push`: apertura por segundo que gana Pansin. `press`: lo que cierra una pulsación entera.
 * `durationMs` es la duración para la que están pensados: con más `speed`, la puerta se mueve más deprisa
 * en los dos sentidos, así que los ritmos que hay que aguantar no cambian.
 */
const LEVELS = {
  1: { durationMs: 5000, push: 0.15, press: 0.068 },
  2: { durationMs: 5000, push: 0.2, press: 0.0675 },
  3: { durationMs: 4500, push: 0.25, press: 0.069 },
};

/**
 * Límite al machaque: la fuerza del aprendiz se recarga a `perSecond` pulsaciones por segundo y guarda como
 * mucho `reserve`. Hasta ese ritmo, cada pulsación vale entera. Dos avisos a menos de `samePressMs` son la
 * misma pulsación.
 */
const STRENGTH = { perSecond: 7, reserve: 1.3, samePressMs: 30 };

/** Cuánto se anuncia cada embestida. No se acorta con `speed`: es el tiempo de reacción. */
export const WARN_MS = 400;
/**
 * En cada tramo de `everyMs` hay una embestida de `lastsMs`. La base empuja `base` veces lo normal y la
 * embestida pone el resto del tramo: al acabar cada tramo, Pansin ha empujado lo mismo que sin ellas.
 * De media cae a mitad del tramo, para que cerrar pronto o tarde no salga más a cuenta.
 */
const LUNGE = { everyMs: 1400, lastsMs: 300, base: 0.6 };

const SCORE = { last: 50, instant: 100 };

/** Qué está haciendo Pansin: empujar, coger impulso o embestir. */
export type DoorMood = 'calm' | 'warn' | 'lunge';

export interface DoorOptions {
  difficulty: Difficulty;
  variant: number;
  durationMs: number;
  rng: Rng;
}

export interface Door {
  /** De 0 (cerrada) a 1 (abierta de par en par). */
  readonly aperture: number;
  readonly mood: DoorMood;
  /** Pulsaciones que han contado. */
  readonly presses: number;
  /** Tiempo desde la última que contó (o desde el principio). */
  readonly idleMs: number;
  readonly elapsedMs: number;
  /** Aparece al cerrarla, al abrirse del todo o al agotarse el tiempo, y ya no cambia. */
  readonly result: MicrogameResult | undefined;
  update(dtMs: number): void;
  /** Un empujón del aprendiz. Devuelve si ha contado. */
  press(): boolean;
}

export function createDoor({ difficulty, variant, durationMs, rng }: DoorOptions): Door {
  const { lunges } = VARIANTS[variant]!;
  const level = LEVELS[difficulty];
  const scale = durationMs / level.durationMs;
  const push = level.push / scale;
  const pressGain = level.press / scale;
  const everyMs = LUNGE.everyMs * scale;
  const lastsMs = LUNGE.lastsMs * scale;
  const extra = (push * (1 - LUNGE.base) * everyMs) / 1000;

  // Sorteadas todas al empezar: así el azar no depende de cómo se juegue.
  // Antes de la primera tiene que caber el aviso, y el mismo margen queda al final de cada tramo.
  const latest = Math.max(WARN_MS, everyMs - lastsMs - WARN_MS);
  const starts = lunges
    ? Array.from(
        { length: Math.ceil(durationMs / everyMs) },
        (_, i) => i * everyMs + WARN_MS + rng.next() * (latest - WARN_MS),
      )
    : [];

  /** Todo lo que ha empujado Pansin hasta `ms`. Solo crece, y no depende de los fotogramas. */
  const pushed = (ms: number) =>
    starts.reduce(
      (sum, start) => sum + extra * Math.min(1, Math.max(0, (ms - start) / lastsMs)),
      (push * (lunges ? LUNGE.base : 1) * ms) / 1000,
    );

  let elapsedMs = 0;
  /** Todo lo que ha cerrado el aprendiz. */
  let held = 0;
  let presses = 0;
  let lastPressMs = 0;
  let strength = STRENGTH.reserve;
  let strengthMs = 0;
  let result: MicrogameResult | undefined;

  const apertureAt = (ms: number) => START_APERTURE + pushed(ms) - held;

  const fail = (timeLeftMs: number) => {
    result = { success: false, score: 0, timeLeftMs };
  };

  return {
    get aperture() {
      return Math.min(1, Math.max(0, apertureAt(elapsedMs)));
    },
    get mood() {
      for (const start of starts) {
        if (elapsedMs >= start && elapsedMs < start + lastsMs) return 'lunge';
        if (elapsedMs < start && elapsedMs >= start - WARN_MS) return 'warn';
      }
      return 'calm';
    },
    get presses() {
      return presses;
    },
    get idleMs() {
      return elapsedMs - lastPressMs;
    },
    get elapsedMs() {
      return elapsedMs;
    },
    get result() {
      return result;
    },
    update(dtMs) {
      if (result) return;
      const next = Math.min(elapsedMs + dtMs, durationMs);
      if (apertureAt(next) >= 1) {
        // El momento exacto del portazo, aunque el fotograma sea largo.
        let [before, after] = [elapsedMs, next];
        for (let i = 0; i < 40; i++) {
          const middle = (before + after) / 2;
          if (apertureAt(middle) >= 1) after = middle;
          else before = middle;
        }
        elapsedMs = after;
        fail(Math.round(durationMs - elapsedMs));
        return;
      }
      elapsedMs = next;
      // El margen es por las sumas con decimales de muchos fotogramas.
      if (durationMs - elapsedMs < 1e-6) fail(0);
    },
    press() {
      if (result || (presses > 0 && elapsedMs - lastPressMs < STRENGTH.samePressMs)) return false;
      strength = Math.min(
        STRENGTH.reserve,
        strength + ((elapsedMs - strengthMs) * STRENGTH.perSecond) / 1000,
      );
      strengthMs = elapsedMs;
      const given = Math.min(1, strength);
      strength -= given;
      lastPressMs = elapsedMs;
      presses++;
      held += pressGain * given;
      if (apertureAt(elapsedMs) > 0) return true;
      // Cerrada: lo que sobre del empujón no cuenta.
      held = START_APERTURE + pushed(elapsedMs);
      const timeLeftMs = Math.round(durationMs - elapsedMs);
      const score = Math.round(
        SCORE.last + (SCORE.instant - SCORE.last) * (timeLeftMs / durationMs),
      );
      result = { success: true, score, timeLeftMs };
      return true;
    },
  };
}
