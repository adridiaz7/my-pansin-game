/**
 * Llegadas: quién entra, qué pide y cuánto tarda el siguiente. Todo sale del RNG con semilla,
 * así que una jornada se puede repetir.
 *
 * Los productos salen de una bolsa: se sacan todos sin devolverlos y, al vaciarse, se rellena. Un sorteo
 * independiente por cliente daba rachas del mismo pedido.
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
  /** Espera entre una llegada y la siguiente. */
  intervalMs?: { min: number; max: number };
}

export function createArrivals({
  rng,
  clientTypes,
  products,
  intervalMs = SHOP.arrivalIntervalMs,
}: ArrivalsOptions): Arrivals {
  if (clientTypes.length === 0 || products.length === 0) {
    throw new RangeError('Hacen falta al menos un cliente y un producto');
  }

  let bag: ProductId[] = [];
  let previous: ProductId | undefined;
  const lastOrder = new Map<ClientTypeId, ProductId>();

  /** Saca un producto de la bolsa. Evita, si puede, el pedido anterior y el último de ese cliente. */
  function draw(type: ClientTypeId): ProductId {
    if (bag.length === 0) bag = [...products];
    const fresh = bag.filter((item) => item !== previous && item !== lastOrder.get(type));
    const product = pick(rng, fresh.length > 0 ? fresh : bag);
    bag.splice(bag.indexOf(product), 1);
    previous = product;
    lastOrder.set(type, product);
    return product;
  }

  return {
    next(present) {
      const free = clientTypes.filter((type) => !present.includes(type));
      const type = pick(rng, free.length > 0 ? free : clientTypes);
      return { type, product: draw(type) };
    },
    nextDelayMs() {
      return randomInt(rng, intervalMs.min, intervalMs.max);
    },
  };
}
