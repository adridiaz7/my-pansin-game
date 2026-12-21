/**
 * Generador aleatorio con semilla: la misma semilla produce siempre la misma secuencia.
 * No se guarda su estado: cada flujo independiente nace de su propio texto
 * (por ejemplo, `"semilla/dia-3/clientes"`).
 */
export interface Rng {
  /** Número decimal en [0, 1), como `Math.random()` pero reproducible. */
  next(): number;
}

/** Hash FNV-1a de 32 bits sobre los códigos UTF-16 del texto: lo convierte en un número. */
function hashSeed(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Crea un generador (algoritmo mulberry32). Un número y su texto (`42` y `"42"`) son la misma
 * semilla. Lanza `RangeError` si la semilla numérica no es un entero seguro.
 */
export function createRng(seed: number | string): Rng {
  if (typeof seed === 'number' && !Number.isSafeInteger(seed)) {
    throw new RangeError(`La semilla debe ser un entero seguro, no ${seed}`);
  }
  let state = hashSeed(String(seed));

  return {
    next() {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
}

/** Entero entre `min` y `max`, ambos incluidos. */
export function randomInt(rng: Rng, min: number, max: number): number {
  if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || min > max) {
    throw new RangeError(`Rango no válido: ${min}..${max}`);
  }
  return min + Math.floor(rng.next() * (max - min + 1));
}

/** Un elemento de la lista al azar, sin modificarla. Lanza `RangeError` si está vacía. */
export function pick<T>(rng: Rng, items: readonly T[]): T {
  if (items.length === 0) {
    throw new RangeError('No se puede elegir de una lista vacía');
  }
  return items[randomInt(rng, 0, items.length - 1)] as T;
}
