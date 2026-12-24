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

  it('reparte los productos en bolsas: cada cuatro pedidos salen los cuatro', () => {
    for (const seed of ['a', 'b', 'c']) {
      const products = sequence(seed).map(({ product }) => product);
      for (let i = 0; i + PRODUCT_IDS.length <= products.length; i += PRODUCT_IDS.length) {
        const bag = products.slice(i, i + PRODUCT_IDS.length);
        expect([...bag].sort()).toEqual([...PRODUCT_IDS].sort());
      }
    }
  });

  it('nunca salen dos pedidos iguales seguidos, tampoco al cambiar de bolsa', () => {
    for (const seed of ['a', 'b', 'c', 'd', 'e']) {
      const products = sequence(seed).map(({ product }) => product);
      products.slice(1).forEach((product, i) => expect(product).not.toBe(products[i]));
    }
  });

  it('un cliente que vuelve pide otra cosa mientras la bolsa lo permita', () => {
    let repeated = 0;
    let visits = 0;
    for (let day = 0; day < 200; day++) {
      const last = new Map<string, string>();
      for (const { type, product } of sequence(`dia-${day}`)) {
        if (last.has(type)) visits++;
        if (last.get(type) === product) repeated++;
        last.set(type, product);
      }
    }
    // Con un sorteo puro sería el 25 %.
    expect(repeated / visits).toBeLessThan(0.12);
  });

  it('con un solo producto, sale siempre ese', () => {
    const arrivals = createArrivals({
      rng: createRng('a'),
      clientTypes: CLIENT_TYPE_IDS,
      products: ['barra'],
    });
    for (let i = 0; i < 5; i++) expect(arrivals.next([]).product).toBe('barra');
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
    const present = CLIENT_TYPE_IDS.filter((id) => id !== 'luchador');
    for (let i = 0; i < 30; i++) {
      expect(arrivals.next(present).type).toBe('luchador');
    }
    // Con todos presentes, alguno tiene que repetirse.
    expect(CLIENT_TYPE_IDS).toContain(arrivals.next(CLIENT_TYPE_IDS).type);
  });

  it('los que se estrenan hoy entran los primeros, una vez cada uno, y luego como los demás', () => {
    const debuts = ['momia', 'mago'] as const;
    for (let seed = 0; seed < 50; seed++) {
      const arrivals = createArrivals({
        rng: createRng(`estreno-${seed}`),
        clientTypes: CLIENT_TYPE_IDS,
        products: PRODUCT_IDS,
        debuts,
      });
      const types = Array.from({ length: 40 }, () => arrivals.next([]).type);
      expect([...types.slice(0, 2)].sort()).toEqual(['mago', 'momia']);
      const later = types.slice(2).filter((type) => type === 'momia' || type === 'mago').length;
      expect(later).toBeLessThan(15);
    }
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
