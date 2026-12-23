import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import type { Difficulty } from '../types';
import { createToast, VARIANTS, type Toast } from './logic';

const DURATION = 5000;
const STEP = 10;

const toast = (options: { difficulty?: Difficulty; variant?: number; seed?: string } = {}) =>
  createToast({
    difficulty: options.difficulty ?? 1,
    variant: options.variant ?? 0,
    durationMs: DURATION,
    rng: createRng(options.seed ?? 'a'),
  });

/** Avanza hasta que se cumpla la condición y devuelve cuánto ha tardado. */
function advanceUntil(game: Toast, done: () => boolean): number {
  let elapsed = 0;
  while (!done()) {
    if (elapsed > DURATION * 2) throw new Error('No llega nunca');
    game.update(STEP);
    elapsed += STEP;
  }
  return elapsed;
}

describe('¡Dorado!', () => {
  it('el pan pasa de crudo a dorado y de dorado a quemado', () => {
    const game = toast();
    expect(game.state).toBe('raw');
    advanceUntil(game, () => game.state !== 'raw');
    expect(game.state).toBe('golden');
    advanceUntil(game, () => game.state !== 'golden');
    expect(game.state).toBe('burnt');
  });

  it('sacarlo dorado es un acierto', () => {
    const game = toast();
    advanceUntil(game, () => game.state === 'golden');
    game.takeOut();
    expect(game.result).toMatchObject({ success: true });
    expect(game.result!.score).toBeGreaterThan(0);
    expect(game.result!.timeLeftMs).toBeGreaterThan(0);
  });

  it('sacarlo crudo o quemado es un fallo', () => {
    const raw = toast();
    raw.takeOut();
    expect(raw.result).toMatchObject({ success: false, score: 0 });

    const burnt = toast();
    advanceUntil(burnt, () => burnt.state === 'burnt');
    burnt.takeOut();
    expect(burnt.result).toMatchObject({ success: false, score: 0 });
  });

  it('si no se saca, se falla al agotarse el tiempo y no antes', () => {
    const game = toast();
    expect(advanceUntil(game, () => game.result !== undefined)).toBe(DURATION);
    expect(game.result).toEqual({ success: false, score: 0, timeLeftMs: 0 });
  });

  it('una vez resuelto, nada cambia el resultado', () => {
    const game = toast();
    game.takeOut();
    const { result, progress } = game;
    game.update(DURATION);
    game.takeOut();
    expect(game.result).toBe(result);
    expect(game.progress).toBe(progress);
  });

  it('cuanto más en el centro del dorado, más puntos', () => {
    const early = toast();
    const golden = advanceUntil(early, () => early.state === 'golden');
    const measure = toast();
    const burnt = advanceUntil(measure, () => measure.state === 'burnt');
    early.takeOut();

    const centered = toast();
    centered.update((golden + burnt) / 2);
    centered.takeOut();
    expect(centered.result!.score).toBeGreaterThan(early.result!.score);
    expect(centered.result!.score).toBeLessThanOrEqual(100);
  });

  it('a más dificultad, menos margen', () => {
    const margin = (difficulty: Difficulty) => {
      const game = toast({ difficulty });
      advanceUntil(game, () => game.state === 'golden');
      return advanceUntil(game, () => game.state !== 'golden');
    };
    expect(margin(2)).toBeLessThan(margin(1));
    expect(margin(3)).toBeLessThan(margin(2));
  });

  it('con cualquier semilla se puede ganar y siempre llega a quemarse', () => {
    for (let i = 0; i < 100; i++) {
      for (const difficulty of [1, 2, 3] as const) {
        const game = toast({ difficulty, seed: `semilla-${i}` });
        const golden = advanceUntil(game, () => game.state === 'golden');
        expect(golden).toBeGreaterThan(DURATION * 0.3);
        advanceUntil(game, () => game.state === 'burnt');
        expect(game.result).toBeUndefined();
      }
    }
  });

  it('el momento cambia con la semilla, y con la misma se repite', () => {
    const moment = (seed: string) => {
      const game = toast({ seed });
      return advanceUntil(game, () => game.state === 'golden');
    };
    expect(moment('a')).toBe(moment('a'));
    expect(new Set(['a', 'b', 'c', 'd'].map(moment)).size).toBeGreaterThan(1);
  });

  it('la segunda variante engaña: se dora de golpe al final', () => {
    const [steady, sudden] = VARIANTS.map((_, variant) => toast({ variant }));
    steady!.update(DURATION * 0.2);
    sudden!.update(DURATION * 0.2);
    expect(sudden!.progress).toBeLessThan(steady!.progress);
  });
});
