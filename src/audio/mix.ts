/**
 * La mezcla: cuánto sube o baja cada sonido según para qué sirve. Lo que hace el jugador manda; los avisos
 * acompañan, y las voces y la música se apartan mientras se juega. Los valores, en `AUDIO.mix`.
 */
import { AUDIO } from '../config';

/** `action`: lo que se hace en un microjuego. `event`: un aviso de la tienda. `scene`: las escenas, tal cual. */
export type SoundRole = 'action' | 'event' | 'scene';

/** Lo fuerte que se oye: la energía del trozo más sonoro. El pico engaña, porque un chasquido apenas se oye. */
export function loudness(samples: ArrayLike<number>, sampleRate: number): number {
  const size = Math.max(1, Math.round(sampleRate * 0.05));
  let loudest = 0;
  for (let from = 0; from < samples.length; from += size) {
    let energy = 0;
    const to = Math.min(samples.length, from + size);
    for (let i = from; i < to; i++) energy += samples[i]! ** 2;
    loudest = Math.max(loudest, Math.sqrt(energy / size));
  }
  return loudest;
}

/** Por cuánto se multiplica. Las acciones se igualan entre sí: las flojas suben más. */
export function mixGain(role: SoundRole, loud: number): number {
  const { actionLoudness, actionGain, eventGain } = AUDIO.mix;
  if (role === 'scene') return 1;
  if (role === 'event') return eventGain;
  if (loud <= 0) return 1;
  return Math.min(actionGain.max, Math.max(actionGain.min, actionLoudness / loud));
}

/** El papel de lo que se pide sin decirlo: las escenas llevan su prefijo. */
export const roleOf = (name: string): SoundRole =>
  /^(intro|final)\./.test(name) ? 'scene' : 'event';
