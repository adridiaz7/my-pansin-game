/**
 * Quién llega en una dimensión: los clientes de siempre, un bocata garantizado cada pocos y los esbirros cuando
 * toca. Cumple lo mismo que las llegadas de la tienda, así que la cola no nota la diferencia.
 */
import { INFINITE } from '../../config';
import { createArrivals, type Arrivals, type ArrivalsOptions } from '../arrivals';

export interface DimensionArrivalsOptions extends Omit<ArrivalsOptions, 'debuts'> {
  /** Si ya toca otro esbirro. */
  wantsMinion(): boolean;
  /** Multiplica la espera entre llegadas: menos de 1, más prisa. */
  pace(): number;
}

export function createDimensionArrivals({
  wantsMinion,
  pace,
  ...options
}: DimensionArrivalsOptions): Arrivals {
  const usual = createArrivals(options);
  let count = 0;

  return {
    next(present) {
      if (wantsMinion() && !present.includes('esbirro')) {
        return { type: 'esbirro', product: 'flotantes' };
      }
      count++;
      const arrival = usual.next(present);
      return count % INFINITE.bocataEvery === 0 ? { ...arrival, product: 'bocata' } : arrival;
    },
    invited: (type) => usual.invited(type),
    nextDelayMs: (when) => usual.nextDelayMs(when) * pace(),
  };
}
