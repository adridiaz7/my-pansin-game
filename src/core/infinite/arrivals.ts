/**
 * Quién llega en una dimensión: los clientes de siempre, un bocata garantizado cada pocos y los esbirros cuando
 * toca. Cumple lo mismo que las llegadas de la tienda, así que la cola no nota la diferencia.
 */
import { INFINITE } from '../../config';
import { createArrivals, type Arrivals, type ArrivalsOptions } from '../arrivals';

export interface DimensionArrivalsOptions extends Omit<ArrivalsOptions, 'debuts'> {
  /** Si ya toca otro esbirro. */
  wantsMinion(): boolean;
  /** Acaba de salir uno: se avisa al momento, antes que los eventos de la tienda. */
  minionSent?(): void;
  /** Multiplica la espera entre llegadas: menos de 1, más prisa. */
  pace(): number;
}

export function createDimensionArrivals({
  wantsMinion,
  minionSent,
  pace,
  ...options
}: DimensionArrivalsOptions): Arrivals {
  const usual = createArrivals(options);
  let count = 0;

  return {
    next(present) {
      if (wantsMinion() && !present.includes('esbirro')) {
        minionSent?.();
        return { type: 'esbirro', product: 'disparos' };
      }
      count++;
      const arrival = usual.next(present);
      return count % INFINITE.bocataEvery === 0 ? { ...arrival, product: 'bocata' } : arrival;
    },
    invited: (type) => usual.invited(type),
    nextDelayMs: (when) => usual.nextDelayMs(when) * pace(),
  };
}
