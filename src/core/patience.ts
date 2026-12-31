import { PATIENCE_THRESHOLDS } from '../config';

/** Las tres caras del cliente: tranquilo, alterado y enfadado (GDD §5.1). */
export type MoodState = 'calm' | 'upset' | 'angry';

/** Fracciones de la barra: tranquilo por encima de `calmAbove`, enfadado por debajo de `angryBelow`. */
export interface PatienceThresholds {
  calmAbove: number;
  angryBelow: number;
}

export type PatienceChange =
  { type: 'state'; from: MoodState; to: MoodState } | { type: 'depleted' };

/** Paciencia de un cliente. Los cambios se devuelven: quien la llama sabe de qué cliente son. */
export interface Patience {
  /** Cuánta barra queda, de 0 a 1. */
  readonly ratio: number;
  /** Tiempo que falta para que se agote. */
  readonly remainingMs: number;
  readonly state: MoodState;
  readonly depleted: boolean;
  /** Pasa tiempo simulado. Un valor cero, negativo o no finito se ignora. */
  advance(dtMs: number): PatienceChange[];
  /** Resta de golpe una fracción de la barra. Lanza `RangeError` si es negativa o no finita. */
  penalize(fraction: number): PatienceChange[];
  /** Devuelve una fracción de la barra, sin pasar del máximo. Si ya se agotó, nada. */
  restore(fraction: number): PatienceChange[];
}

export interface PatienceOptions {
  /** Tiempo que tarda en agotarse la barra entera. */
  durationMs: number;
  thresholds?: PatienceThresholds;
}

/** Margen para que los errores de coma flotante no muevan los umbrales. */
const EPSILON = 1e-9;

const MOODS: readonly MoodState[] = ['calm', 'upset', 'angry'];

export function createPatience({
  durationMs,
  thresholds = PATIENCE_THRESHOLDS,
}: PatienceOptions): Patience {
  const { calmAbove, angryBelow } = thresholds;
  if (!Number.isFinite(durationMs) || durationMs <= 0) {
    throw new RangeError(`Duración de paciencia no válida: ${durationMs}`);
  }
  if (!(angryBelow > 0 && angryBelow <= calmAbove && calmAbove < 1)) {
    throw new RangeError(`Umbrales de paciencia no válidos: ${calmAbove} y ${angryBelow}`);
  }

  let remainingMs = durationMs;
  let state: MoodState = 'calm';

  const moodFor = (ratio: number): MoodState => {
    if (ratio > calmAbove + EPSILON) return 'calm';
    return ratio < angryBelow - EPSILON ? 'angry' : 'upset';
  };

  const consume = (ms: number): PatienceChange[] => {
    if (remainingMs === 0) return [];
    remainingMs -= ms;
    if (remainingMs <= durationMs * EPSILON) remainingMs = 0;

    const changes: PatienceChange[] = [];
    const target = moodFor(remainingMs / durationMs);
    // Un salto grande avisa también de los estados intermedios.
    for (const next of MOODS.slice(MOODS.indexOf(state) + 1, MOODS.indexOf(target) + 1)) {
      changes.push({ type: 'state', from: state, to: next });
      state = next;
    }
    if (remainingMs === 0) changes.push({ type: 'depleted' });
    return changes;
  };

  return {
    get ratio() {
      return remainingMs / durationMs;
    },
    get remainingMs() {
      return remainingMs;
    },
    get state() {
      return state;
    },
    get depleted() {
      return remainingMs === 0;
    },
    advance(dtMs) {
      return Number.isFinite(dtMs) && dtMs > 0 ? consume(dtMs) : [];
    },
    penalize(fraction) {
      if (!Number.isFinite(fraction) || fraction < 0) {
        throw new RangeError(`Penalización no válida: ${fraction}`);
      }
      return consume(fraction * durationMs);
    },
    restore(fraction) {
      if (!Number.isFinite(fraction) || fraction <= 0 || remainingMs === 0) return [];
      remainingMs = Math.min(durationMs, remainingMs + fraction * durationMs);
      const from = state;
      state = moodFor(remainingMs / durationMs);
      return state === from ? [] : [{ type: 'state', from, to: state }];
    },
  };
}
