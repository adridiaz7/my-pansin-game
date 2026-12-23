import { QUAKE } from '../../config';
import type { Point } from '../coords';

/** Cuánto se descoloca la imagen a los `sinceMs` de sonar las tripas: primero avisa, luego sacude y se apaga. */
export function quakeOffset(sinceMs: number): Point {
  const shakingMs = sinceMs - QUAKE.warnMs;
  const lengthMs = QUAKE.totalMs - QUAKE.warnMs;
  if (shakingMs <= 0 || shakingMs >= lengthMs) return { x: 0, y: 0 };
  const force = QUAKE.amplitude * Math.sin((shakingMs / lengthMs) * Math.PI) ** 0.5;
  const angle = (shakingMs / 1000) * QUAKE.frequency * Math.PI * 2;
  // Dos ritmos distintos: si fueran el mismo, sería un vaivén y no un temblor.
  return { x: force * Math.sin(angle), y: force * 0.5 * Math.sin(angle * 1.7) };
}
