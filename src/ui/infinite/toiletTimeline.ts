import { INFINITE } from '../../config';
import type { Point } from '../coords';

/** Cuándo pasa cada cosa en el váter y por dónde vuela el que cae. Solo números: el dibujo, en `ToiletView.ts`. */

/** El centro de la taza, en la columna de la derecha. */
export const BOWL: Point = { x: 896, y: 486 };
/** Lo que el cliente tiembla antes de transformarse, lo que vuela y lo que se celebra su caída. */
export const RAGE_MS = 450;
export const FLIGHT_MS = 850;
export const SPLASH_MS = 1_100;
export const FLUSH_MS = 1_000;
export const FLOOD_MS = 1_500;

/** A esta altura cruza: por encima del mostrador, para no tapar el microjuego. */
const LANE_Y = 104;
/** Parte del vuelo que gasta en llegar a la columna; el resto, cae. */
const CROSS = 0.6;

/** Dónde está el zurullo al cabo de `t` (de 0 a 1): cruza por la cola y se deja caer en la taza. */
export function turdAt(from: Point, t: number): Point {
  const across = Math.min(1, t / CROSS);
  const down = Math.max(0, (t - CROSS) / (1 - CROSS));
  const lane = Math.min(from.y, LANE_Y);
  const y = lane - Math.sin(across * Math.PI) * 26;
  return { x: from.x + (BOWL.x - from.x) * across, y: y + (BOWL.y - lane) * down ** 2 };
}

/** Cuánto crece el váter al caer alguien: se aplasta, rebota, se queda grande un momento y vuelve. */
export function splashScale(ms: number): { x: number; y: number } {
  const t = ms / SPLASH_MS;
  if (t >= 1) return { x: 1, y: 1 };
  const poses: readonly [number, number, number][] = [
    [0, 1, 1],
    [0.1, 1.6, 0.95],
    [0.22, 1.25, 1.55],
    [0.34, 1.4, 1.4],
    [0.8, 1.4, 1.4],
    [1, 1, 1],
  ];
  const next = poses.findIndex(([at]) => at > t);
  const [a, b] = [poses[next - 1]!, poses[next]!];
  const share = (t - a[0]) / (b[0] - a[0]);
  return { x: a[1] + (b[1] - a[1]) * share, y: a[2] + (b[2] - a[2]) * share };
}

/** Los que se ven dentro mientras se vacía. */
export function drained(from: number, to: number, ms: number): number {
  const left = Math.max(0, 1 - ms / FLUSH_MS);
  return Math.min(INFINITE.clog.max, to + Math.ceil((from - to) * left));
}
