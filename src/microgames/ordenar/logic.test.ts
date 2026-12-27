import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import { AREA, casesOf, FRAME_MS, handOn, playOut } from '../botHand.testkit';
import type { Difficulty } from '../types';
import { createLaundryBot } from './bot';
import { BASE_DURATION_MS, createLaundry, VARIANTS, LEVELS, movesLeft } from './logic';

const make = (
  options: { difficulty?: Difficulty; variant?: number; seed?: string; durationMs?: number } = {},
) => {
  const { difficulty = 1, variant = 0, seed = 'a', durationMs = BASE_DURATION_MS } = options;
  return createLaundry({ difficulty, variant, durationMs, rng: createRng(seed), ...AREA });
};
const botFor = (game: ReturnType<typeof make>) => createLaundryBot(game, 100);

describe('¡Ordena!', () => {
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

  it('empieza desordenado, con los que hay que mover en cada nivel', () => {
    for (const options of casesOf(BASE_DURATION_MS, 2)) {
      expect(movesLeft(make(options).line)).toBe(LEVELS[options.difficulty].moves);
    }
  });

  it('al arrastrar uno, los demás le hacen hueco sin perder su orden', () => {
    const game = make();
    const before = game.line.map(({ id }) => id);
    const hand = handOn(game);
    hand.down({ x: game.slotX(0), y: 100 });
    hand.move({ x: game.slotX(3), y: 100 });
    expect(game.line.map(({ id }) => id)).toEqual([...before.slice(1), before[0]]);
  });

  it('no se gana hasta soltar', () => {
    const game = make();
    const hand = handOn(game);
    const bot = botFor(game);
    while (movesLeft(game.line) > 0) bot(hand);
    if (hand.at) {
      expect(game.result).toBeUndefined();
      hand.up();
    }
    expect(game.result).toMatchObject({ success: true });
  });

  it('en la segunda variante uno acaba siendo el peor de todos', () => {
    for (let i = 0; i < 40; i++) {
      const game = make({ variant: 1, seed: `w${i}` });
      while (!game.worsened) game.update(FRAME_MS);
      const worst = [...game.line].sort((a, b) => b.dirt - a.dirt)[0]!;
      expect(worst.id).toBe(game.victim);
      expect(new Set(game.line.map(({ dirt }) => dirt)).size).toBe(game.line.length);
    }
  });
});
