import { describe, expect, it } from 'vitest';
import { SHOP } from '../config';
import { createOrder } from './order';
import { RECIPES } from './recipes';

const RETRIES = SHOP.retriesPerOrder;

describe('pedido', () => {
  it('empieza por el primer paso de su receta', () => {
    const order = createOrder('tarta');
    expect(order.step).toBe(RECIPES.tarta[0]);
    expect(order.stepIndex).toBe(0);
    expect(order.retriesLeft).toBe(RETRIES);
    expect(order.failures).toBe(0);
  });

  it('al acertar pasa al paso siguiente', () => {
    const order = createOrder('tarta');
    expect(order.succeed()).toBe('next');
    expect(order.step).toBe(RECIPES.tarta[1]);
  });

  it('al acertar el último paso el pedido queda completo', () => {
    const order = createOrder('barra');
    order.succeed();
    expect(order.succeed()).toBe('done');
  });

  it('al fallar se repite solo ese paso', () => {
    const order = createOrder('tarta');
    order.succeed();
    expect(order.fail()).toBe('retry');
    expect(order.step).toBe(RECIPES.tarta[1]);
    expect(order.failures).toBe(1);
  });

  it('los reintentos se comparten entre todos los pasos del pedido', () => {
    const order = createOrder('tarta');
    order.fail();
    order.succeed();
    order.fail();
    expect(order.retriesLeft).toBe(Math.max(0, RETRIES - 2));
  });

  it('fallar sin reintentos agota el pedido', () => {
    const order = createOrder('barra');
    for (let i = 0; i < RETRIES; i++) expect(order.fail()).toBe('retry');
    expect(order.fail()).toBe('exhausted');
    expect(order.retriesLeft).toBe(0);
  });
});
