import { describe, expect, it } from 'vitest';
import { PRODUCT_IDS, RECIPES } from './recipes';

describe('recetas', () => {
  it('cada producto se prepara en 1, 2 o 3 pasos', () => {
    for (const product of PRODUCT_IDS) {
      expect(RECIPES[product].length, product).toBeGreaterThanOrEqual(1);
      expect(RECIPES[product].length, product).toBeLessThanOrEqual(3);
    }
  });

  it('ninguna receta repite un paso', () => {
    for (const product of PRODUCT_IDS) {
      expect(new Set(RECIPES[product]).size, product).toBe(RECIPES[product].length);
    }
  });

  it('no hay dos productos con la misma receta', () => {
    const recipes = PRODUCT_IDS.map((product) => RECIPES[product].join());
    expect(new Set(recipes).size).toBe(PRODUCT_IDS.length);
  });
});
