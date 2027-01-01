import { OPENING } from '../../microgames/duelo/film';
import type { Point } from '../../microgames/pointerGame';

/**
 * Cómo llega el jefe del infinito: apagón e irrupción. Solo números: el dibujo está en `ArrivalView.ts`. Su sombra
 * acaba justo donde el duelo lo saca de la oscuridad, así que de una pantalla a otra no se nota el cambio.
 */

/** `hunt`, si ya rondaba: se planta detrás del primero → parpadea la luz → la cola huye → a oscuras, se acerca → el duelo. `again`, al repetir; `fall`, vuelve la luz. */
export type ArrivalStage = 'hunt' | 'flicker' | 'flee' | 'shadow' | 'ready' | 'again' | 'fall';

export const ARRIVAL_MS: Readonly<Record<ArrivalStage, number>> = {
  hunt: 1_700,
  flicker: 750,
  flee: 1_150,
  /** Sin prisa: cada paso pesa. */
  shadow: 6_300,
  /** Lo que dure el duelo. */
  ready: 0,
  again: 2_300,
  fall: 700,
};

export type ArrivalCue = 'light' | 'run' | 'blackout' | 'breath' | 'step';
/** Lo que suena, y cuándo. */
export const CUES: Readonly<
  Record<ArrivalStage, readonly (readonly [ms: number, cue: ArrivalCue])[]>
> = {
  hunt: [],
  flicker: [
    [0, 'light'],
    [420, 'light'],
  ],
  flee: [[0, 'run']],
  shadow: [
    [0, 'blackout'],
    [300, 'breath'],
    [1_700, 'step'],
    [2_900, 'step'],
    [3_500, 'breath'],
    [4_100, 'step'],
    [5_300, 'step'],
  ],
  ready: [],
  again: [
    [300, 'step'],
    [1_400, 'step'],
  ],
  fall: [],
};
/** Lo grande que se ve antes del primer paso y tras cada uno; 1, como en el duelo. */
const SIZES: Partial<Record<ArrivalStage, readonly number[]>> = {
  shadow: [0.15, 0.25, 0.4, 0.64, 1],
  again: [0.4, 0.64, 1],
};
/** Lo que tarda en dar la zancada, y lo que se ladea con ella. */
const STEP_MS = 620;
const LEAN = 0.035;
/** Al fondo: dónde pisa, en píxeles de juego. */
const FAR: Point = { x: 480, y: 352 };
/** La pantalla del duelo mide 1280×720, y el juego, 960×540. */
const TO_GAME = 0.75;

/** El primer plano del duelo, en píxeles de juego: dónde pisa y a qué escala se ve su dibujo. */
export const CLOSE_UP = {
  x: ((OPENING.body.x - OPENING.camera.x) * OPENING.camera.zoom + 640) * TO_GAME,
  y: ((OPENING.body.y - OPENING.camera.y) * OPENING.camera.zoom + 360) * TO_GAME,
  scale: OPENING.body.scale * OPENING.camera.zoom * TO_GAME,
};

export interface ArrivalFrame {
  /** Lo oscura que está la tienda, de 0 a 1. */
  dark: number;
  /** Lo que se ve el resplandor de detrás: sin él, no se distingue su silueta. */
  glow: number;
  /** Dónde pisa su sombra y a qué escala. */
  x: number;
  y: number;
  scale: number;
  /** Lo que se ladea al andar, en radianes: a un lado y a otro. */
  lean: number;
}

const ease = (value: number, from: number, to: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const mix = (from: number, to: number, share: number) => from + (to - from) * share;

function sizeAt(stage: ArrivalStage, ms: number): number {
  const sizes = SIZES[stage];
  if (!sizes) return 1;
  const steps = CUES[stage].filter(([, cue]) => cue === 'step');
  return steps.reduce(
    (size, [at], i) => mix(size, sizes[i + 1]!, ease(ms, at, at + STEP_MS)),
    sizes[0]!,
  );
}

function leanAt(stage: ArrivalStage, ms: number): number {
  return CUES[stage]
    .filter(([, cue]) => cue === 'step')
    .reduce((lean, [at], i) => {
      const t = Math.min(1, Math.max(0, (ms - at) / STEP_MS));
      return lean + (i % 2 ? -1 : 1) * LEAN * Math.sin(t * Math.PI);
    }, 0);
}

function darkAt(stage: ArrivalStage, ms: number): number {
  if (stage === 'hunt') return 0.35 * ease(ms, 0, ARRIVAL_MS.hunt);
  if (stage === 'flee') return mix(0.5, 0.62, ms / ARRIVAL_MS.flee);
  if (stage === 'fall') return 1 - ease(ms, 0, ARRIVAL_MS.fall);
  if (stage !== 'flicker') return 1;
  const out = (ms < 160 && ms > 0) || (ms > 420 && ms < 600);
  return out ? 0.82 : 0.4;
}

export function arrivalFrame(stage: ArrivalStage, elapsedMs: number): ArrivalFrame {
  const ms = Math.min(ARRIVAL_MS[stage], elapsedMs);
  const size = sizeAt(stage, ms);
  const near = (size - 0.15) / 0.85;
  const end = ARRIVAL_MS[stage];
  // Se apaga del todo al llegar: el duelo empieza a oscuras.
  const fadeIn = stage === 'shadow' ? ease(ms, 400, 1_300) : ease(ms, 0, 300);
  const glow = SIZES[stage] ? fadeIn * (1 - ease(ms, end - 250, end)) : 0;
  return {
    dark: darkAt(stage, ms),
    glow,
    x: mix(FAR.x, CLOSE_UP.x, near),
    y: mix(FAR.y, CLOSE_UP.y, near),
    scale: CLOSE_UP.scale * size,
    lean: leanAt(stage, ms),
  };
}

/** Lo que suena entre dos momentos: incluye el primero y no el último. */
export const cuesBetween = (stage: ArrivalStage, fromMs: number, toMs: number): ArrivalCue[] =>
  CUES[stage].filter(([at]) => at >= fromMs && at < toMs).map(([, cue]) => cue);
