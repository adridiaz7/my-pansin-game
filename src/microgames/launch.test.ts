import { describe, expect, it } from 'vitest';
import { ACTION_BUTTON, COUNTER_TOP } from '../config';
import { planMicrogame } from './launch';

const definition = {
  kind: 'step',
  id: 'falso',
  usesActionButton: false,
  baseDurationMs: 6000,
  variants: 3,
  products: ['barra', 'tarta'],
} as const;
const order = { product: 'barra', difficulty: 1, speed: 1, rush: false, seed: 'a' } as const;

describe('preparar un microjuego', () => {
  it('la zona queda bajo el mostrador, también en hora punta', () => {
    expect(planMicrogame(definition, order).area.y).toBeGreaterThan(COUNTER_TOP.normal);
    expect(planMicrogame(definition, { ...order, rush: true }).area.y).toBeGreaterThan(
      COUNTER_TOP.rush,
    );
  });

  it('si usa el botón, la zona le deja sitio', () => {
    const { area } = planMicrogame({ ...definition, usesActionButton: true }, order);
    expect(area.x + area.width).toBeLessThanOrEqual(ACTION_BUTTON.x);
  });

  it('dura su tiempo base a dificultad 1 y menos con más dificultad o más velocidad', () => {
    const base = planMicrogame(definition, order).durationMs;
    expect(base).toBe(6000);
    expect(planMicrogame(definition, { ...order, difficulty: 2 }).durationMs).toBeLessThan(base);
    expect(planMicrogame(definition, { ...order, speed: 2 }).durationMs).toBe(base / 2);
  });

  it('sortea todas las variantes, y siempre la misma con la misma semilla', () => {
    const drawn = (seed: string) => planMicrogame(definition, { ...order, seed }).variant;
    const seeds = Array.from({ length: 60 }, (_, i) => `semilla-${i}`);
    expect(new Set(seeds.map(drawn))).toEqual(new Set([0, 1, 2]));
    expect(seeds.map(drawn)).toEqual(seeds.map(drawn));
  });

  it('se puede forzar una variante', () => {
    expect(planMicrogame(definition, { ...order, variant: 2 }).variant).toBe(2);
  });

  it('el producto no cambia el sorteo: misma semilla, misma variante', () => {
    const variant = (product: 'barra' | 'tarta', seed: string) =>
      planMicrogame(definition, { ...order, product, seed }).variant;
    for (const seed of ['a', 'b', 'c', 'd']) {
      expect(variant('tarta', seed)).toBe(variant('barra', seed));
    }
  });

  it('se niega a preparar un producto que el microjuego no declara', () => {
    expect(() => planMicrogame(definition, { ...order, product: 'magdalena' })).toThrow(
      /falso.*magdalena/,
    );
  });

  it('un imprevisto vale para cualquier pedido', () => {
    const incident = {
      kind: 'incident',
      id: 'susto',
      usesActionButton: false,
      baseDurationMs: 6000,
      variants: 3,
    } as const;
    expect(planMicrogame(incident, { ...order, product: 'magdalena' }).durationMs).toBe(6000);
  });
});
