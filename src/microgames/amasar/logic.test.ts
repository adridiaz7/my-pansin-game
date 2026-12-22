import { describe, expect, it } from 'vitest';
import { MICROGAME } from '../../config';
import type { Difficulty } from '../types';
import { BASE_DURATION_MS, createDough, VARIANTS, type Dough } from './logic';

const DIFFICULTIES = [1, 2, 3] as const;
const DOCILE = 0;
const REBEL = 1;

const durationOf = (difficulty: Difficulty, speed = 1) =>
  (BASE_DURATION_MS * MICROGAME.durationByDifficulty[difficulty]) / speed;

const dough = (difficulty: Difficulty = 1, variant = DOCILE, speed = 1) =>
  createDough({ difficulty, variant, durationMs: durationOf(difficulty, speed) });

const press = (game: Dough, times: number) => {
  for (let i = 0; i < times; i++) game.press();
};

/** Juega a ritmo constante, con el primer golpe tras `firstMs` de reacción. */
function playAt(game: Dough, pressesPerSecond: number, firstMs: number): boolean {
  game.update(firstMs);
  while (!game.result) {
    game.press();
    game.update(1000 / pressesPerSecond);
  }
  return game.result.success;
}

describe('¡Amasa!', () => {
  it('empieza sin amasar y sin resultado', () => {
    const game = dough();
    expect(game.amount).toBe(0);
    expect(game.presses).toBe(0);
    expect(game.result).toBeUndefined();
  });

  it('cada golpe da la misma forma a la masa', () => {
    const game = dough();
    game.press();
    expect(game.presses).toBe(1);
    expect(game.amount).toBeCloseTo(1 / game.goal);
    game.press();
    expect(game.amount).toBeCloseTo(2 / game.goal);
  });

  it('llegar a la meta es un acierto', () => {
    const game = dough();
    press(game, game.goal - 1);
    expect(game.result).toBeUndefined();
    game.press();
    expect(game.result).toMatchObject({ success: true });
    expect(game.amount).toBe(1);
  });

  it('sin golpes, falla al agotarse el tiempo y no antes', () => {
    const game = dough();
    game.update(durationOf(1) - 1);
    expect(game.result).toBeUndefined();
    game.update(1);
    expect(game.result).toEqual({ success: false, score: 0, timeLeftMs: 0 });
  });

  it('quedarse a un golpe es un fallo', () => {
    const game = dough();
    press(game, game.goal - 1);
    game.update(durationOf(1));
    expect(game.result).toMatchObject({ success: false, score: 0 });
  });

  it('una vez resuelto, nada cambia', () => {
    const game = dough(1, REBEL);
    press(game, game.goal);
    const { result, presses } = game;
    game.press();
    game.update(durationOf(1));
    expect(game.result).toBe(result);
    expect(game.presses).toBe(presses);
    expect(game.amount).toBe(1);
  });

  it('cuanto antes se termina, más puntos, entre 50 y 100', () => {
    const fast = dough();
    press(fast, fast.goal);
    const slow = dough();
    slow.update(durationOf(1) - 1);
    press(slow, slow.goal);
    expect(fast.result!.score).toBe(100);
    expect(slow.result!.score).toBe(50);
    expect(slow.result!.timeLeftMs).toBe(1);
  });

  it('la masa dócil no retrocede', () => {
    const game = dough(3, DOCILE);
    press(game, 3);
    const before = game.amount;
    game.update(2000);
    expect(game.amount).toBe(before);
    expect(game.shrinking).toBe(false);
  });

  it('la masa rebelde aguanta un momento y después se encoge', () => {
    for (const difficulty of DIFFICULTIES) {
      const game = dough(difficulty, REBEL);
      press(game, 4);
      const before = game.amount;
      game.update(300);
      expect(game.amount).toBe(before);
      expect(game.shrinking).toBe(false);
      game.update(600);
      expect(game.amount).toBeLessThan(before);
      expect(game.shrinking).toBe(true);
      game.press();
      expect(game.shrinking).toBe(false);
    }
  });

  it('la masa rebelde nunca encoge por debajo de cero', () => {
    const game = dough(3, REBEL);
    game.press();
    game.update(2500);
    expect(game.amount).toBe(0);
    expect(game.shrinking).toBe(false);
  });

  it('encoger no depende de cómo se repartan los fotogramas', () => {
    const [one, many] = [dough(2, REBEL), dough(2, REBEL)];
    press(one, 8);
    press(many, 8);
    one.update(1000);
    for (let i = 0; i < 100; i++) many.update(10);
    expect(many.amount).toBeCloseTo(one.amount);
  });

  it('a más dificultad, la rebelde encoge antes y más deprisa', () => {
    const lost = (difficulty: Difficulty) => {
      const game = dough(difficulty, REBEL);
      press(game, 9);
      game.update(1000);
      return 9 - game.amount * game.goal;
    };
    expect(lost(2)).toBeGreaterThan(lost(1));
    expect(lost(3)).toBeGreaterThan(lost(2));
  });

  it('a más dificultad, más golpes por segundo: unos 3, 4 y 4,7', () => {
    const rates = DIFFICULTIES.map((d) => dough(d).goal / (durationOf(d) / 1000));
    expect(rates[0]).toBeCloseTo(3, 0);
    expect(Math.abs(rates[1]! - 4)).toBeLessThan(0.2);
    expect(Math.abs(rates[2]! - 4.7)).toBeLessThan(0.2);
  });

  it('nunca exige más de 5 golpes por segundo, aunque suba el tempo', () => {
    for (const difficulty of DIFFICULTIES) {
      for (let speed = 1; speed <= 2; speed += 0.05) {
        const game = dough(difficulty, DOCILE, speed);
        expect(game.goal / (durationOf(difficulty, speed) / 1000)).toBeLessThanOrEqual(5);
      }
    }
  });

  it('con más tempo hay menos tiempo y la meta baja', () => {
    expect(dough(1, DOCILE, 1.5).goal).toBeLessThan(dough(1).goal);
  });

  it('a 5,5 golpes por segundo se gana siempre y a 2 se pierde siempre', () => {
    for (const difficulty of DIFFICULTIES) {
      for (const variant of VARIANTS.keys()) {
        expect(playAt(dough(difficulty, variant), 5.5, 300)).toBe(true);
        expect(playAt(dough(difficulty, variant), 2, 300)).toBe(false);
      }
    }
  });
});
