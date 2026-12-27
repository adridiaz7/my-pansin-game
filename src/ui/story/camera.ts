/** Lo que comparten las escenas en primera persona: cómo se mueve la cámara y cómo asoma un ruido escrito. */
import { GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH } from '../../config';

/** A qué punto se mira y desde cómo de cerca. */
export interface Camera {
  x: number;
  y: number;
  zoom: number;
}

export interface Walk {
  from: number;
  steps: number;
}

export const CENTER: Camera = { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2, zoom: 1 };

/** Cuánto lleva hecho, de 0 a 1, lo que empieza en `from` y dura `lasts`. */
export const part = (ms: number, from: number, lasts: number) =>
  Math.min(1, Math.max(0, (ms - from) / lasts));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const between = (a: Camera, b: Camera, t: number): Camera => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  zoom: a.zoom + (b.zoom - a.zoom) * t,
});

/** El vaivén de la cabeza: baja a mitad de cada paso y se ladea a un pie y al otro. */
export function sway(ms: number, walks: readonly Walk[], stepMs: number): { x: number; y: number } {
  for (const { from, steps } of walks) {
    const done = (ms - from) / stepMs;
    if (done <= 0 || done >= steps) continue;
    const dip = Math.sin((done % 1) * Math.PI);
    return { x: dip * (Math.floor(done) % 2 ? 4 : -4), y: dip * 7 };
  }
  return { x: 0, y: 0 };
}

/** El pie toca el suelo cuando la cabeza está más baja. */
export const footsteps = ({ from, steps }: Walk, stepMs: number) =>
  Array.from({ length: steps }, (_, i) => ({
    at: from + (i + 0.5) * stepMs,
    sound: 'intro.paso',
  }));

/** Que no asome el borde del dibujo, ni en la pantalla más ancha. */
export function inside({ x, y, zoom }: Camera): Camera {
  const reachX = (MAX_GAME_WIDTH / 2) * (1 - 1 / zoom);
  const reachY = (GAME_HEIGHT / 2) * (1 - 1 / zoom);
  const clamp = (value: number, center: number, reach: number) =>
    Math.min(center + reach, Math.max(center - reach, value));
  return { x: clamp(x, CENTER.x, reachX), y: clamp(y, CENTER.y, reachY), zoom };
}

const POP_MS = 160;

/** Cuánto se ve, de 0 a 1, un ruido escrito que salió en `from`. */
export const written = (ms: number, from: number, lasts: number) =>
  part(ms, from, POP_MS) * (1 - part(ms, from + lasts - POP_MS, POP_MS));

/** Los sonidos de una escena: lo que empieza pasado `fromMs` y hasta `toMs`, incluido. */
export function cueSheet(cues: readonly { at: number; sound: string }[]) {
  const sorted = [...cues].sort((a, b) => a.at - b.at);
  return (fromMs: number, toMs: number): string[] =>
    sorted.filter(({ at }) => at > fromMs && at <= toMs).map(({ sound }) => sound);
}
