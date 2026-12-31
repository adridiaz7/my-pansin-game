import { describe, expect, it } from 'vitest';
import { INFINITE } from '../../config';
import { createRng } from '../rng';
import { createDimensionArrivals } from './arrivals';

const make = (options: { wantsMinion?: () => boolean; pace?: () => number } = {}) =>
  createDimensionArrivals({
    rng: createRng('a'),
    clientTypes: ['abuela', 'rana', 'monja'],
    products: ['cafe', 'barra'],
    wantsMinion: () => false,
    pace: () => 1,
    ...options,
  });

describe('llegadas de una dimensión', () => {
  it('garantiza un bocata cada pocos clientes', () => {
    const arrivals = make();
    const products = Array.from({ length: 12 }, () => arrivals.next([]).product);
    products.forEach((product, i) => {
      expect(product === 'bocata').toBe((i + 1) % INFINITE.bocataEvery === 0);
    });
  });

  it('trae a un esbirro cuando toca, pero nunca a dos a la vez', () => {
    const arrivals = make({ wantsMinion: () => true });
    expect(arrivals.next([])).toEqual({ type: 'esbirro', product: 'flotantes' });
    expect(arrivals.next(['esbirro']).type).not.toBe('esbirro');
  });

  it('con más presión llegan antes', () => {
    const slow = make().nextDelayMs();
    expect(make({ pace: () => 0.5 }).nextDelayMs()).toBeCloseTo(slow / 2);
  });
});
