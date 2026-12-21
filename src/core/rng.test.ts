import { describe, expect, it } from 'vitest';
import { createRng, pick, randomInt, type Rng } from './rng';

const take = (rng: Rng, count: number): number[] => Array.from({ length: count }, () => rng.next());

/** Rng de mentira que devuelve siempre el mismo valor, para probar los extremos. */
const fixed = (value: number): Rng => ({ next: () => value });

describe('createRng', () => {
  it('la misma semilla repite la secuencia', () => {
    expect(take(createRng('pan'), 20)).toEqual(take(createRng('pan'), 20));
  });

  it('semillas distintas dan secuencias distintas', () => {
    expect(take(createRng('pan'), 5)).not.toEqual(take(createRng('pam'), 5));
  });

  it('una semilla fija da siempre estos valores de referencia', () => {
    // FNV-1a("foobar") = 0xbf9cf968 (vector publicado de FNV). Los valores salen de pasar esa
    // semilla por la implementación de mulberry32 incluida en Phaser (scripts/perf/scenarios.js).
    expect(take(createRng('foobar'), 4)).toEqual([
      0.9410142793785781, 0.3306495966389775, 0.35216344334185123, 0.02072003297507763,
    ]);
  });

  it('42 como número equivale a "42" como texto', () => {
    expect(take(createRng(42), 5)).toEqual(take(createRng('42'), 5));
  });

  it('rechaza semillas numéricas que no sean enteros seguros', () => {
    for (const seed of [Number.NaN, Infinity, -Infinity, 1.5, 2 ** 53]) {
      expect(() => createRng(seed)).toThrow(RangeError);
    }
  });

  it('next queda en [0, 1)', () => {
    for (const value of take(createRng('rango'), 1000)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});

describe('randomInt', () => {
  it('incluye ambos extremos', () => {
    expect(randomInt(fixed(0), -2, 3)).toBe(-2);
    expect(randomInt(fixed(0.999999), -2, 3)).toBe(3);
    expect(randomInt(fixed(0.5), 7, 7)).toBe(7);
  });

  it('rechaza rangos invertidos o con extremos no enteros', () => {
    expect(() => randomInt(fixed(0), 3, 2)).toThrow(RangeError);
    expect(() => randomInt(fixed(0), 0.5, 2)).toThrow(RangeError);
    expect(() => randomInt(fixed(0), 0, Infinity)).toThrow(RangeError);
    expect(() => randomInt(fixed(0), Number.NaN, 2)).toThrow(RangeError);
  });
});

describe('pick', () => {
  it('elige un elemento sin alterar la lista', () => {
    const items = ['molde', 'baguette', 'hogaza'] as const;
    expect(pick(fixed(0), items)).toBe('molde');
    expect(pick(fixed(0.999999), items)).toBe('hogaza');
    expect(items).toEqual(['molde', 'baguette', 'hogaza']);
  });

  it('falla si la lista está vacía', () => {
    expect(() => pick(fixed(0), [])).toThrow(RangeError);
  });
});
