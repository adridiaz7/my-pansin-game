import { CLOCK_MAX_STEP_MS } from '../config';

/** Por qué está parado el juego. Cada motivo se quita por separado. */
export type PauseReason = 'menu' | 'hidden' | 'rotate';

/** Reloj simulado: el tiempo solo avanza cuando la presentación se lo da (ESPECIFICACIONES §4.3). */
export interface Clock {
  /**
   * Recibe el tiempo real transcurrido y devuelve el tiempo simulado que ha pasado.
   * Un valor cero, negativo o no finito se ignora.
   */
  advance(dtMs: number): number;
  /** Tiempo simulado acumulado. */
  readonly nowMs: number;
  /** Multiplicador del tiempo: menor que 1 es cámara lenta. */
  readonly timeScale: number;
  /** Lanza `RangeError` si la escala no es un número finito mayor que cero. */
  setTimeScale(scale: number): void;
  readonly paused: boolean;
  pause(reason: PauseReason): void;
  resume(reason: PauseReason): void;
}

export interface ClockOptions {
  /** Máximo tiempo real admitido en un solo avance; el exceso se descarta. */
  maxStepMs?: number;
}

export function createClock({ maxStepMs = CLOCK_MAX_STEP_MS }: ClockOptions = {}): Clock {
  const pauseReasons = new Set<PauseReason>();
  let nowMs = 0;
  let timeScale = 1;

  return {
    advance(dtMs) {
      if (pauseReasons.size > 0 || !Number.isFinite(dtMs) || dtMs <= 0) {
        return 0;
      }
      const simulatedMs = Math.min(dtMs, maxStepMs) * timeScale;
      nowMs += simulatedMs;
      return simulatedMs;
    },
    get nowMs() {
      return nowMs;
    },
    get timeScale() {
      return timeScale;
    },
    setTimeScale(scale) {
      if (!Number.isFinite(scale) || scale <= 0) {
        throw new RangeError(`Escala de tiempo no válida: ${scale}`);
      }
      timeScale = scale;
    },
    get paused() {
      return pauseReasons.size > 0;
    },
    pause(reason) {
      pauseReasons.add(reason);
    },
    resume(reason) {
      pauseReasons.delete(reason);
    },
  };
}
