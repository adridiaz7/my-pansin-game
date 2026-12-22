import { describe, expect, it } from 'vitest';
import { ACTION_BUTTON, COUNTER_TOP } from '../config';
import { planMicrogame } from './launch';

const definition = { usesActionButton: false, baseDurationMs: 6000, variants: 3 };
const order = { difficulty: 1, speed: 1, rush: false, seed: 'a' } as const;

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
});
