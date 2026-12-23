import { PRODUCT_IDS, RECIPES, type ProductId } from '../../core/recipes';

/** Productos que la tienda puede ofrecer: aquellos cuyos pasos tienen todos un microjuego que los sabe hacer. */
export function availableProducts(
  microgames: readonly { id: string; products?: readonly ProductId[] }[],
): ProductId[] {
  return PRODUCT_IDS.filter((product) =>
    RECIPES[product].every((step) =>
      microgames.some(({ id, products }) => id === step && products?.includes(product)),
    ),
  );
}
