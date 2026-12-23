import { describe, expect, it } from 'vitest';
import { PRODUCT_IDS, RECIPES } from '../../core/recipes';
import { availableProducts } from './availableProducts';

const step = (id: string, ...products: (typeof PRODUCT_IDS)[number][]) => ({ id, products });

describe('productos que ofrece la tienda', () => {
  it('ninguno sin microjuegos', () => {
    expect(availableProducts([])).toEqual([]);
  });

  it('solo los que tienen todos sus pasos', () => {
    const steps = [step('cortar', 'pan_rebanadas'), step('amasar', 'barra', 'tarta')];
    expect(availableProducts(steps)).toEqual(['pan_rebanadas']);
  });

  it('el microjuego del paso tiene que saber preparar el producto', () => {
    const steps = [step('amasar', 'barra'), step('hornear', 'tarta')];
    expect(availableProducts(steps)).toEqual([]);
  });

  it('los imprevistos no son pasos: ni cuentan ni estorban', () => {
    expect(availableProducts([step('cortar', 'pan_rebanadas'), { id: 'espantar' }])).toEqual([
      'pan_rebanadas',
    ]);
  });

  it('todos cuando no falta ningún paso', () => {
    const steps = Object.values(RECIPES)
      .flat()
      .map((id) => step(id, ...PRODUCT_IDS));
    expect(availableProducts(steps)).toEqual([...PRODUCT_IDS]);
  });
});
