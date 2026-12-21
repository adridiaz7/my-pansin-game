/**
 * Generador aleatorio con semilla: la misma semilla produce siempre la misma secuencia.
 * Aquí solo está la interfaz; la implementación llega en T0.2.
 */
export interface Rng {
  /** Número decimal en [0, 1), como `Math.random()` pero reproducible. */
  next(): number;
}
