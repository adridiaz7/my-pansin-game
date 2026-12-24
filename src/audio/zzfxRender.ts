/**
 * Único sitio que importa ZzFX. Al cargarse, ZzFX crea su `AudioContext`: por eso los tests de
 * Node lo cargan solo después de simular ese objeto (ver `sfx.test.ts`).
 */
import { ZZFX } from 'zzfx';
import { type SfxParams, toZzfxArray } from './sfx';

/** Genera las muestras de un efecto (mono, 44100 Hz). Es determinista: no usa el azar. */
export function renderSamples(params: SfxParams): Float32Array<ArrayBuffer> {
  return ZZFX.buildSamples(...toZzfxArray(params));
}

/** El contexto de audio compartido por todo lo que suena en la mesa. */
export function contextoAudio(): AudioContext {
  return ZZFX.audioContext;
}

/** Frecuencia de muestreo de las muestras generadas. */
export const SAMPLE_RATE = ZZFX.sampleRate;
