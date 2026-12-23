/**
 * La racha (GDD §7.2): cumplido el objetivo, cada pedido perfecto seguido paga más. No sabe de clientes
 * ni de objetivos; el día le dice cuándo empieza y qué ha pasado.
 */
import { MONEY } from '../config';

export interface Streak {
  /** Pedidos perfectos seguidos. */
  readonly count: number;
  readonly best: number;
  /** Monedas que ha dado en total; romperla no las quita. */
  readonly earned: number;
  /** Un pedido servido. Devuelve las monedas de más. */
  serve(perfect: boolean): number;
  break(): void;
}

export function createStreak(): Streak {
  const { perOrder, max } = MONEY.streak;
  let count = 0;
  let best = 0;
  let earned = 0;

  return {
    get count() {
      return count;
    },
    get best() {
      return best;
    },
    get earned() {
      return earned;
    },
    serve(perfect) {
      count = perfect ? count + 1 : 0;
      best = Math.max(best, count);
      const bonus = Math.min(max, count * perOrder);
      earned += bonus;
      return bonus;
    },
    break() {
      count = 0;
    },
  };
}
