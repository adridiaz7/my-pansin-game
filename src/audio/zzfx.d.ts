/**
 * Tipos mínimos de ZzFX 1.4.0 (el paquete no trae declaraciones). Solo se declara lo que usamos.
 * Licencia de ZzFX: MIT, ver CREDITOS.md.
 */
declare module 'zzfx' {
  export const ZZFX: {
    /** Frecuencia de muestreo con la que se generan las muestras (44100 Hz). */
    readonly sampleRate: number;
    /** Contexto de audio que crea ZzFX al cargarse (un único contexto para todo el juego). */
    readonly audioContext: AudioContext;
    /** Genera las muestras (Float32Array) de un sonido a partir de sus 21 parámetros posicionales. */
    buildSamples(...parameters: number[]): Float32Array<ArrayBuffer>;
  };
}
