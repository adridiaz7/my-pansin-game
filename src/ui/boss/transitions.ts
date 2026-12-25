import { BOSS_UI } from '../../config';
import type { ShutterFrame } from './cinematic';

/**
 * Los pasos de una pantalla a otra que no son parte del guion del jefe. Sin Phaser: solo cuánto se ha
 * movido cada cosa en un instante.
 */

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** El microjuego que se va: `ms` desde que se corta. `null`: ya se ha ido. */
export function leaveFrame(ms: number): { offsetY: number; alpha: number } | null {
  const { leaveMs, leavePx } = BOSS_UI.transition;
  if (ms >= leaveMs) return null;
  const t = clamp(ms / leaveMs);
  return { offsetY: leavePx * t * t, alpha: 1 - smooth(t) };
}

/** La mesa y su juego: suben, se pasan un poco y se asientan. `progress` va de 0 a 1. */
export function riseFrame(progress: number): { offsetY: number; alpha: number } {
  const t = clamp(progress) - 1;
  const overshoot = 1.2;
  const eased = 1 + (overshoot + 1) * t ** 3 + overshoot * t ** 2;
  return {
    offsetY: progress >= 1 ? 0 : BOSS_UI.transition.risePx * (1 - eased),
    alpha: clamp(progress * 2.5),
  };
}

/** La evaluación que aparece: `ms` desde que sale. */
export function revealFrame(ms: number): { alpha: number; zoom: number } {
  const { revealMs, revealZoom } = BOSS_UI.transition;
  const t = clamp(ms / revealMs);
  const left = (1 - t) ** 3;
  return { alpha: 1 - left, zoom: 1 + (revealZoom - 1) * left };
}

/** La persiana del día anterior, que sube. `null`: ya no está. */
export function raiseFrame(ms: number): ShutterFrame | null {
  const { raiseMs } = BOSS_UI.transition;
  if (ms >= raiseMs) return null;
  const open = clamp(ms / raiseMs);
  return {
    down: 1,
    sinceLandMs: Number.MAX_SAFE_INTEGER,
    // Sigue con sus bollos.
    knocks: 3,
    sinceKnockMs: Infinity,
    // Con 0 no se ve la llave: la apertura de cada jefe solo pasa una vez.
    open: 0,
    lift: smooth(open),
  };
}
