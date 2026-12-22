/** El pedido de un cliente: por qué paso de la receta va y cuántos fallos le quedan (GDD §5.3). */
import { SHOP } from '../config';
import { RECIPES, type ProductId, type RecipeStep } from './recipes';

export interface Order {
  readonly product: ProductId;
  /** Posición en la receta, desde 0. */
  readonly stepIndex: number;
  /** El microjuego que toca ahora. */
  readonly step: RecipeStep;
  readonly retriesLeft: number;
  readonly failures: number;
  /** Da por bueno el paso actual; `'done'` si era el último. */
  succeed(): 'next' | 'done';
  /** Falla el paso actual, que hay que repetir; `'exhausted'` si no quedaban reintentos. */
  fail(): 'retry' | 'exhausted';
}

export function createOrder(product: ProductId): Order {
  const recipe = RECIPES[product];
  let stepIndex = 0;
  let failures = 0;

  return {
    product,
    get stepIndex() {
      return stepIndex;
    },
    get step() {
      return recipe[stepIndex]!;
    },
    get retriesLeft() {
      return Math.max(0, SHOP.retriesPerOrder - failures);
    },
    get failures() {
      return failures;
    },
    succeed() {
      if (stepIndex === recipe.length - 1) return 'done';
      stepIndex++;
      return 'next';
    },
    fail() {
      failures++;
      return failures > SHOP.retriesPerOrder ? 'exhausted' : 'retry';
    },
  };
}
