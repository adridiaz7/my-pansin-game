import type { MoodState } from '../../core/patience';

/**
 * Lo que se mueve en un instante: depende solo del estado y del tiempo simulado. El gesto de cada
 * estado ya viene dibujado en su sprite (GUIA-ARTE §4.2).
 */
export interface MoodEffects {
  /** Desplazamiento del sprite entero, en píxeles de juego. Nunca hacia arriba. */
  offsetX: number;
  offsetY: number;
  /** Cuánto ha resbalado la gota, o null si no hay. */
  sweatDrop: number | null;
  /** Fotograma del humo, o null si no hay. */
  smokeFrame: number | null;
}

export const SMOKE_FRAMES = 8;
export const SWEAT_STEPS = 5;

/** Ritmos en milisegundos de tiempo simulado. */
const BREATH_MS = { calm: 2600, upset: 1400 };
const TREMBLE = { everyMs: 1000, stepMs: 70 };
const SWEAT_STEP_MS = 250;
const SHAKE_STEP_MS = 60;
const SMOKE_STEP_MS = 110;

/** Las sacudidas solo van hacia los lados y hacia abajo: hacia arriba asomaría un hueco. */
const SHAKE_X = [0, 1, 0, -1];

const step = (timeMs: number, stepMs: number, count: number) => Math.floor(timeMs / stepMs) % count;

/** Onda continua entre 0 (arriba) y 1 px (abajo). */
const breath = (timeMs: number, periodMs: number) =>
  (1 - Math.cos((2 * Math.PI * timeMs) / periodMs)) / 2;

export function moodEffects(mood: MoodState, timeMs: number): MoodEffects {
  const effects: MoodEffects = { offsetX: 0, offsetY: 0, sweatDrop: null, smokeFrame: null };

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
        sweatDrop: step(timeMs, SWEAT_STEP_MS, SWEAT_STEPS),
      };
    }
    case 'angry':
      return {
        ...effects,
        offsetX: SHAKE_X[step(timeMs, SHAKE_STEP_MS, SHAKE_X.length)]!,
        offsetY: step(timeMs, SHAKE_STEP_MS, 2),
        smokeFrame: step(timeMs, SMOKE_STEP_MS, SMOKE_FRAMES),
      };
  }
}
