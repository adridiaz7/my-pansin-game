/** Las cartas de un panel llegan como bolsas cerradas y se giran una a una. Solo tiempos; lo dibuja `cardsView.ts`. */
export const DEAL = { waits: 350, gap: 220, turns: 300 };

/** Cuánto se ha girado la carta, de 0 (cerrada) a 1 (a la vista). */
export function turnOf(ms: number, i: number): number {
  const t = (ms - DEAL.waits - i * DEAL.gap) / DEAL.turns;
  return Math.min(1, Math.max(0, t));
}

/** Cuándo están todas a la vista. */
export const dealtAt = (count: number) => DEAL.waits + (count - 1) * DEAL.gap + DEAL.turns;
