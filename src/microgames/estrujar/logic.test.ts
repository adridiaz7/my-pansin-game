import { describe, expect, it } from 'vitest';
import { createHug, NEEDED, VARIANTS, type Hug } from './logic';

const FRAME = 16;
const make = (options: Partial<Parameters<typeof createHug>[0]> = {}) =>
  createHug({ difficulty: 1, variant: 0, durationMs: 60_000, ...options });
/** Aprieta hasta que se cumple y suelta. */
function squeezeUntil(hug: Hug, stop: (hug: Hug) => boolean): void {
  hug.press();
  for (let i = 0; i < 1000 && !stop(hug) && hug.squeeze > -1; i++) hug.update(FRAME);
  hug.release();
}
const rest = (hug: Hug) => {
  for (let i = 0; i < 60; i++) hug.update(FRAME);
};

describe('¡Estruja!', () => {
  it('soltar en su punto echa un gas, y con tres se gana', () => {
    for (let variant = 0; variant < VARIANTS.length; variant++) {
      for (const difficulty of [1, 2, 3] as const) {
        const hug = make({ variant, difficulty });
        for (let i = 1; i <= NEEDED; i++) {
          squeezeUntil(hug, ({ ready }) => ready);
          expect(hug.done).toBe(i);
          expect(hug.last).toMatchObject({ kind: 'fart' });
          rest(hug);
        }
        expect(hug.result).toMatchObject({ success: true });
      }
    }
  });

  it('soltar pronto no vale, pero tampoco quita nada', () => {
    const hug = make();
    squeezeUntil(hug, ({ ready }) => ready);
    rest(hug);
    squeezeUntil(hug, ({ squeeze }) => squeeze > 0.3);
    expect(hug.done).toBe(1);
    expect(hug.last).toMatchObject({ kind: 'weak' });
  });

  it('pasarse no vale, y hay que levantar el dedo para volver a apretar', () => {
    const hug = make();
    hug.press();
    for (let i = 0; i < 400; i++) hug.update(FRAME);
    expect(hug.last).toMatchObject({ kind: 'burst' });
    expect(hug.done).toBe(0);
    expect(hug.squeeze).toBe(0);
    hug.release();
    // Soltar después de pasarse no cuenta como un apretón flojo.
    expect(hug.last).toMatchObject({ kind: 'burst' });
    squeezeUntil(hug, ({ ready }) => ready);
    expect(hug.done).toBe(1);
  });

  it('sin tocar nada se acaba el tiempo', () => {
    const hug = make({ durationMs: 1000 });
    for (let i = 0; i < 100; i++) hug.update(FRAME);
    expect(hug.result).toEqual({ success: false, score: 0, timeLeftMs: 0 });
  });

  it('cada fallo baja la puntuación', () => {
    const clean = make();
    const clumsy = make();
    squeezeUntil(clumsy, ({ squeeze }) => squeeze > 0.2);
    rest(clumsy);
    for (const hug of [clean, clumsy]) {
      for (let i = 0; i < NEEDED; i++) {
        squeezeUntil(hug, ({ ready }) => ready);
        rest(hug);
      }
    }
    expect(clumsy.result!.score).toBeLessThan(clean.result!.score);
  });
});
