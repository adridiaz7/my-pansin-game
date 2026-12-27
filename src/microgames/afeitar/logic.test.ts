import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import { AREA, casesOf, handOn, playOut } from '../botHand.testkit';
import type { Difficulty } from '../types';
import { createShaveBot } from './bot';
import { BASE_DURATION_MS, createShave, VARIANTS, MOUTH } from './logic';

const make = (
  options: { difficulty?: Difficulty; variant?: number; seed?: string; durationMs?: number } = {},
) => {
  const { difficulty = 1, variant = 0, seed = 'a', durationMs = BASE_DURATION_MS } = options;
  return createShave({ difficulty, variant, durationMs, rng: createRng(seed), ...AREA });
};
const botFor = (game: ReturnType<typeof make>) => createShaveBot(game);

describe('¡Afeita!', () => {
  it('sin tocar nada se pierde', () => {
    for (const options of casesOf(BASE_DURATION_MS, VARIANTS.length, 5)) {
      expect(playOut(make(options)), JSON.stringify(options)).toMatchObject({ success: false });
    }
  });

  it('se puede ganar con cualquier semilla, también con el ritmo al máximo', () => {
    for (const options of casesOf(BASE_DURATION_MS, VARIANTS.length)) {
      const game = make(options);
      const result = playOut(game, botFor(game));
      expect(result, JSON.stringify(options)).toMatchObject({ success: true });
      expect(result.score).toBeGreaterThan(0);
      expect(result.score).toBeLessThanOrEqual(100);
    }
  });

  it('una pasada no basta: hay que frotar', () => {
    const game = make();
    const { x, y } = game.face;
    const hand = handOn(game);
    hand.down({ x: x - 200, y: y + 120 });
    hand.move({ x: x + 200, y: y + 120 });
    expect(game.shaved).toBe(0);
    expect(game.tufts.some(({ left }) => left < 1)).toBe(true);
  });

  it('pasar por la boca es un corte, y con los justos se pierde', () => {
    const game = make();
    const { x, y } = game.face;
    const mouth = { x, y: y + MOUTH.y };
    const hand = handOn(game);
    for (let cut = 1; cut <= game.maxCuts; cut++) {
      hand.down(mouth);
      expect(game.cuts).toBe(cut);
      // Quedarse encima no cuenta otra vez mientras le escuece.
      hand.move(mouth);
      expect(game.cuts).toBe(cut);
      hand.up();
      game.update(600);
    }
    expect(game.result).toMatchObject({ success: false });
  });

  it('ir deprisa no se salta mechones', () => {
    const game = make();
    const { x, y } = game.face;
    const hand = handOn(game);
    // Tres pasadas de un golpe cada una: a saltos, no tocaría más que las puntas.
    hand.down({ x: x - 200, y: y + 120 });
    for (const side of [1, -1, 1]) hand.move({ x: x + side * 200, y: y + 120 });
    expect(game.shaved).toBeGreaterThan(2);
  });

  it('el cosquilloso se mueve y el otro no', () => {
    const moved = [0, 1].map((variant) => {
      const game = make({ variant });
      const { x } = game.face;
      game.update(400);
      return Math.abs(game.face.x - x);
    });
    expect(moved[0]).toBe(0);
    expect(moved[1]).toBeGreaterThan(10);
  });
});
