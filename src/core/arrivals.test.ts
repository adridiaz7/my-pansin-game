import { describe, expect, it } from 'vitest';
import { SHOP } from '../config';
import { createArrivals } from './arrivals';
import { CLIENT_TYPE_IDS } from './clients';
import { PRODUCT_IDS } from './recipes';
import { createRng } from './rng';

const make = (seed: string) =>
  createArrivals({ rng: createRng(seed), clientTypes: CLIENT_TYPE_IDS, products: PRODUCT_IDS });

const sequence = (seed: string) => {
  const arrivals = make(seed);
  return Array.from({ length: 30 }, () => ({
    ...arrivals.next([]),
    delayMs: arrivals.nextDelayMs(),
  }));
};

describe('llegadas', () => {
  it('la misma semilla trae los mismos clientes, productos y esperas', () => {
    expect(sequence('a')).toEqual(sequence('a'));
  });

  it('con otra semilla cambia la secuencia', () => {
    expect(sequence('a')).not.toEqual(sequence('b'));
  });

  it('solo salen los clientes y productos permitidos', () => {
    const arrivals = createArrivals({
      rng: createRng('a'),
      clientTypes: ['monja'],
      products: ['barra', 'tarta'],
    });
    for (let i = 0; i < 30; i++) {
      const { type, product } = arrivals.next([]);
      expect(type).toBe('monja');
      expect(['barra', 'tarta']).toContain(product);
    }
  });

  it('la espera entre llegadas queda dentro del rango configurado', () => {
    const { min, max } = SHOP.arrivalIntervalMs;
    for (const { delayMs } of sequence('a')) {
      expect(delayMs).toBeGreaterThanOrEqual(min);
      expect(delayMs).toBeLessThanOrEqual(max);
    }
  });

  it('no repite un cliente que ya está en la cola si hay otro disponible', () => {
    const arrivals = make('a');
    for (let i = 0; i < 30; i++) {
      expect(arrivals.next(['abuela', 'monja']).type).toBe('luchador');
    }
    // Con todos presentes, alguno tiene que repetirse.
    expect(CLIENT_TYPE_IDS).toContain(arrivals.next(CLIENT_TYPE_IDS).type);
  });

  it('rechaza una lista vacía de clientes o de productos', () => {
    const rng = createRng('a');
    expect(() => createArrivals({ rng, clientTypes: [], products: PRODUCT_IDS })).toThrow(
      RangeError,
    );
    expect(() => createArrivals({ rng, clientTypes: CLIENT_TYPE_IDS, products: [] })).toThrow(
      RangeError,
    );
  });
});
