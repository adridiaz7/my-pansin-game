/** Lo que se cobra por un pedido servido (GDD §7.2). Funciones puras, en monedas enteras. */
import { MONEY, REPUTATION } from '../config';
import type { ProductId } from './recipes';

export interface SaleInput {
  product: ProductId;
  /** La que había antes de este servicio. */
  reputation: number;
  /** Paciencia que le quedaba al cliente, de 0 a 1. */
  patienceRatio: number;
  failures: number;
  /** Imprevistos resueltos durante el pedido. */
  incidentsSolved: number;
}

export interface Sale {
  readonly price: number;
  readonly speedTip: number;
  readonly perfectTip: number;
  readonly incidentTip: number;
  readonly total: number;
}

export function reputationMultiplier(reputation: number): number {
  const { min, max } = MONEY.multiplier;
  return min + (max - min) * (reputation / REPUTATION.max);
}

export function sale({
  product,
  reputation,
  patienceRatio,
  failures,
  incidentsSolved,
}: SaleInput): Sale {
  const base = MONEY.prices[product];
  const price = Math.round(base * reputationMultiplier(reputation));
  // Las propinas van sobre el precio base: no las toca el multiplicador.
  const speedTip = patienceRatio > MONEY.speedTipAbove ? Math.round(base * MONEY.speedTipRatio) : 0;
  const perfectTip = failures === 0 ? Math.round(base * MONEY.perfectTipRatio) : 0;
  const incidentTip = incidentsSolved * MONEY.incidentTip;
  const total = price + speedTip + perfectTip + incidentTip;
  return { price, speedTip, perfectTip, incidentTip, total };
}
