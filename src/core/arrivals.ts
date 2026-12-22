/**
 * Llegadas: quién entra, qué pide y cuánto tarda el siguiente. Todo sale del RNG con semilla,
 * así que una jornada se puede repetir.
 */
import { SHOP } from '../config';
import type { ClientTypeId } from './clients';
import type { ProductId } from './recipes';
import { pick, randomInt, type Rng } from './rng';

export interface Arrival {
  readonly type: ClientTypeId;
  readonly product: ProductId;
}

export interface Arrivals {
  /** Sortea al cliente que entra. Evita los tipos de `present` mientras quede otro libre. */
  next(present: readonly ClientTypeId[]): Arrival;
  /** Sortea la espera hasta la llegada siguiente. */
  nextDelayMs(): number;
}

export interface ArrivalsOptions {
  rng: Rng;
  clientTypes: readonly ClientTypeId[];
  products: readonly ProductId[];
}

export function createArrivals({ rng, clientTypes, products }: ArrivalsOptions): Arrivals {
  if (clientTypes.length === 0 || products.length === 0) {
    throw new RangeError('Hacen falta al menos un cliente y un producto');
  }

  return {
    next(present) {
      const free = clientTypes.filter((type) => !present.includes(type));
      return {
        type: pick(rng, free.length > 0 ? free : clientTypes),
        product: pick(rng, products),
      };
    },
    nextDelayMs() {
      const { min, max } = SHOP.arrivalIntervalMs;
      return randomInt(rng, min, max);
    },
  };
}
