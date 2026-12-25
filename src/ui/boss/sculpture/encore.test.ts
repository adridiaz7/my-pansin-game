import { describe, expect, it } from 'vitest';
import { createRng } from '../../../core/rng';
import { createDoves, DOVES, type Doves } from './encore';
import { PERCHES } from './layout';

const make = (seed = 'palomas', speed = 1) => createDoves({ rng: createRng(seed), speed });
const flying = (doves: Doves) => doves.doves.filter(({ perched }) => !perched);
const pass = (doves: Doves, ms: number, each?: () => void) => {
  for (let t = 0; t < ms; t += 16) {
    doves.advance(16);
    each?.();
  }
};

describe('las palomas del bis', () => {
  it('al empezar ya hay a quién espantar', () => {
    expect(flying(make()).length).toBeGreaterThanOrEqual(2);
  });

  it('van siempre por la mesa y nunca por debajo del cartel del extra', () => {
    const doves = make();
    pass(doves, 20_000, () => {
      for (const { x, y } of doves.doves) {
        expect(x).toBeGreaterThanOrEqual(DOVES.minX - DOVES.bobPx);
        expect(x).toBeLessThanOrEqual(DOVES.maxX + DOVES.bobPx);
        // El cartel llega hasta y = 216 y la paloma mide 20 hacia arriba.
        expect(y).toBeGreaterThanOrEqual(236);
        expect(y).toBeLessThanOrEqual(510);
      }
    });
  });

  it('tocar una en vuelo la espanta; lejos de todas no pasa nada', () => {
    const doves = make();
    const [dove] = flying(doves);
    expect(doves.tap(dove!.x, dove!.y - 200)).toBeUndefined();
    expect(doves.tap(dove!.x + 30, dove!.y)?.id).toBe(dove!.id);
    expect(doves.doves.some(({ id }) => id === dove!.id)).toBe(false);
  });

  it('la que se posa deja su mancha, ya no se espanta y luego se va sola', () => {
    const doves = make();
    const { id } = flying(doves)[0]!;
    const find = () => doves.doves.find((dove) => dove.id === id);
    for (let t = 0; t < 5_000 && !find()!.perched; t += 16) doves.advance(16);
    const dove = find()!;
    expect(dove.perched).toBe(true);
    expect(doves.landed).toBeGreaterThan(0);
    expect(doves.blots.length).toBeGreaterThan(0);
    expect(doves.tap(dove.x, dove.y)).toBeUndefined();
    pass(doves, DOVES.perchMs + 100);
    expect(find()).toBeUndefined();
  });

  it('cada mancha sale en un sitio de la estatua, y solo una por sitio', () => {
    const doves = make();
    pass(doves, 30_000);
    expect(doves.blots.length).toBeLessThanOrEqual(PERCHES.length);
    expect(doves.landed).toBeGreaterThan(PERCHES.length);
    for (const blot of doves.blots) expect(PERCHES).toContainEqual(blot);
  });

  it('nunca van dos a la vez al mismo sitio', () => {
    const doves = make();
    pass(doves, 20_000, () => {
      const spots = doves.doves.map(({ perch }) => perch);
      expect(new Set(spots).size).toBe(spots.length);
    });
  });

  it('con la misma semilla vienen igual, y en un día rápido vienen más', () => {
    const [a, b, fast] = [make('s'), make('s'), make('s', 1.5)];
    for (const doves of [a, b, fast]) pass(doves, 6_000);
    expect(a.doves).toEqual(b.doves);
    expect(fast.landed).toBeGreaterThan(a.landed);
  });
});
