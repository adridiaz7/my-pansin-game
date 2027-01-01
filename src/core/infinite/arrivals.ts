/**
 * Quién llega en una dimensión: los clientes de siempre, un bocata garantizado cada pocos y los esbirros cuando
 * toca. Cumple lo mismo que las llegadas de la tienda, así que la cola no nota la diferencia.
 */
import { INFINITE } from '../../config';
import type { ClientTypeId } from '../clients';
import { createArrivals, type Arrivals, type ArrivalsOptions } from '../arrivals';

export interface DimensionArrivalsOptions extends Omit<ArrivalsOptions, 'debuts'> {
  /** Si ya toca otro esbirro. */
  wantsMinion(): boolean;
  /** Acaba de salir uno: se avisa al momento, antes que los eventos de la tienda. */
  minionSent?(): void;
  /** Quién llega el primero, si se sabe: el que ya ha asomado en la escena de antes. */
  first?: ClientTypeId | undefined;
  /** Multiplica la espera entre llegadas: menos de 1, más prisa. */
  pace(): number;
}

export function createDimensionArrivals({
  wantsMinion,
  minionSent,
  pace,
  first,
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
      const next = usual.next(present);
      const arrival = count === 1 && first ? { ...next, type: first } : next;
      return count % INFINITE.bocataEvery === 0 ? { ...arrival, product: 'bocata' } : arrival;
    },
    invited: (type) => usual.invited(type),
    nextDelayMs: (when) => usual.nextDelayMs(when) * pace(),
  };
}
