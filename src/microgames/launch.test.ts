import { describe, expect, it } from 'vitest';
import { ACTION_BUTTON, COUNTER_TOP, MICROGAME_AREA } from '../config';
import { toScreen } from '../ui/coords';
import { planMicrogame } from './launch';

const definition = {
  kind: 'step',
  id: 'falso',
  usesActionButton: false,
  baseDurationMs: 6000,
  variants: 3,
  products: ['barra', 'tarta'],
} as const;
const order = { product: 'barra', difficulty: 1, speed: 1, zone: 'normal', seed: 'a' } as const;

describe('preparar un microjuego', () => {
  it('la zona queda bajo el mostrador, también en hora punta', () => {
    expect(planMicrogame(definition, order).area.y).toBeGreaterThan(COUNTER_TOP.normal);
    expect(planMicrogame(definition, { ...order, zone: 'rush' }).area.y).toBeGreaterThan(
      COUNTER_TOP.rush,
    );
  });

  it('si usa el botón, la zona le deja sitio', () => {
    const { area } = planMicrogame({ ...definition, usesActionButton: true }, order);
    expect(area.x + area.width).toBeLessThanOrEqual(ACTION_BUTTON.x);
  });

  it('con el jefe, la zona es la estrecha y no se encoge nada', () => {
    const { area, zone, view } = planMicrogame(definition, { ...order, zone: 'boss' });
    expect(area).toEqual(MICROGAME_AREA.boss.full);
    expect(zone).toEqual(area);
    expect(view.scale).toBe(1);
  });

  it('el que no cabe con el jefe conserva sus medidas y se ve encogido dentro de la zona', () => {
    const wide = { ...definition, needsFullWidth: true };
    const { area, zone, view } = planMicrogame(wide, { ...order, zone: 'boss' });
    const { full } = MICROGAME_AREA.boss;
    expect(area).toEqual(MICROGAME_AREA.normal.full);
    expect(view.scale).toBeLessThan(1);
    expect(zone.width / zone.height).toBeCloseTo(area.width / area.height);
    expect(zone.x).toBeGreaterThanOrEqual(full.x);
    expect(zone.y).toBeGreaterThanOrEqual(full.y);
    expect(zone.x + zone.width).toBeLessThanOrEqual(full.x + full.width);
    expect(zone.y + zone.height).toBeLessThanOrEqual(full.y + full.height);
    // Las dos esquinas del dibujo caen en las de la zona.
    const corner = { x: area.x + area.width, y: area.y + area.height };
    expect(toScreen(area, view)).toMatchObject({ x: zone.x, y: zone.y });
    expect(toScreen(corner, view).x).toBeCloseTo(zone.x + zone.width);
    expect(toScreen(corner, view).y).toBeCloseTo(zone.y + zone.height);
  });

  it('en el infinito, los anchos también se encogen y ninguno pisa la columna de la derecha', () => {
    const wide = { ...definition, needsFullWidth: true };
    for (const game of [definition, wide]) {
      const { zone } = planMicrogame(game, { ...order, zone: 'infinite' });
      expect(zone.x + zone.width).toBeLessThanOrEqual(ACTION_BUTTON.x);
    }
    expect(planMicrogame(wide, { ...order, zone: 'infinite' }).view.scale).toBeLessThan(1);
  });

  it('en la tienda no se encoge nunca', () => {
    const wide = { ...definition, needsFullWidth: true };
    for (const zone of ['normal', 'rush'] as const) {
      const plan = planMicrogame(wide, { ...order, zone });
      expect(plan.area).toEqual(MICROGAME_AREA[zone].full);
      expect(plan.view.scale).toBe(1);
    }
  });

  it('dura su tiempo base a dificultad 1 y menos con más dificultad o más velocidad', () => {
    const base = planMicrogame(definition, order).durationMs;
    expect(base).toBe(6000);
    expect(planMicrogame(definition, { ...order, difficulty: 3 }).durationMs).toBeLessThan(base);
    expect(planMicrogame(definition, { ...order, speed: 2 }).durationMs).toBe(base / 2);
    const capped = { ...definition, maxSpeed: 1.25 };
    expect(planMicrogame(capped, { ...order, speed: 2 }).durationMs).toBe(base / 1.25);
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
