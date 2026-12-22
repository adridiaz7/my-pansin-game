import { PRODUCT_IDS, RECIPES, type ProductId } from '../../core/recipes';
import type { MicrogameDefinition } from '../../microgames/types';

/** Productos que la tienda puede ofrecer: aquellos cuyos pasos tienen todos un microjuego que los sabe hacer. */
export function availableProducts(
  microgames: readonly Pick<MicrogameDefinition, 'id' | 'products'>[],
): ProductId[] {
  return PRODUCT_IDS.filter((product) =>
    RECIPES[product].every((step) =>
      microgames.some(({ id, products }) => id === step && products.includes(product)),
    ),
  );
}
