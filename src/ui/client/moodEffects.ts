import type { MoodState } from '../../core/patience';

/** Qué se ve en un instante: depende solo del estado y del tiempo simulado. */
export interface MoodEffects {
  /** Desplazamiento del sprite entero, en píxeles enteros. */
  offsetX: number;
  offsetY: number;
  brows: 'none' | 'frown' | 'furious';
  mouth: 'none' | 'sad' | 'shout' | 'shoutWide';
  flush: boolean;
  /** Cuánto ha resbalado la gota, o null si no hay. */
  sweatDrop: number | null;
  /** Fotograma del humo, o null si no hay. */
  smokeFrame: number | null;
}

export const SMOKE_FRAMES = 8;

/** Ritmos en milisegundos de tiempo simulado. */
const BREATH_MS = { calm: 2600, upset: 1400 };
const TREMBLE = { everyMs: 1000, stepMs: 70 };
const SWEAT = { stepMs: 250, steps: 5 };
const SHAKE_STEP_MS = 60;
const SHOUT_STEP_MS = 220;
const SMOKE_STEP_MS = 110;

/** Las sacudidas solo van hacia los lados y hacia abajo: hacia arriba asomaría un hueco. */
const SHAKE_X = [0, 1, 0, -1];

const step = (timeMs: number, stepMs: number, count: number) => Math.floor(timeMs / stepMs) % count;

/** La segunda mitad de cada respiración, el cliente baja un píxel. */
const breath = (timeMs: number, periodMs: number) => step(timeMs, periodMs / 2, 2);

export function moodEffects(mood: MoodState, timeMs: number): MoodEffects {
  const effects: MoodEffects = {
    offsetX: 0,
    offsetY: 0,
    brows: 'none',
    mouth: 'none',
    flush: false,
    sweatDrop: null,
    smokeFrame: null,
  };

  switch (mood) {
    case 'calm':
      return { ...effects, offsetY: breath(timeMs, BREATH_MS.calm) };
    case 'upset': {
      // Un escalofrío corto de vez en cuando: derecha, izquierda.
      const tremble = Math.floor((timeMs % TREMBLE.everyMs) / TREMBLE.stepMs);
      return {
        ...effects,
        offsetX: [1, -1, 1, -1][tremble] ?? 0,
        offsetY: breath(timeMs, BREATH_MS.upset),
        brows: 'frown',
        mouth: 'sad',
        sweatDrop: step(timeMs, SWEAT.stepMs, SWEAT.steps),
      };
    }
    case 'angry':
      return {
        ...effects,
        offsetX: SHAKE_X[step(timeMs, SHAKE_STEP_MS, SHAKE_X.length)]!,
        offsetY: step(timeMs, SHAKE_STEP_MS, 2),
        brows: 'furious',
        mouth: step(timeMs, SHOUT_STEP_MS, 2) ? 'shoutWide' : 'shout',
        flush: true,
        smokeFrame: step(timeMs, SMOKE_STEP_MS, SMOKE_FRAMES),
      };
  }
}
