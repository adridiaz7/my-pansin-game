import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import { AREA, casesOf, handOn, playOut } from '../botHand.testkit';
import type { Difficulty } from '../types';
import { createPlungerBot } from './bot';
import { BASE_DURATION_MS, createPlunger, VARIANTS, STROKE } from './logic';

const make = (
  options: { difficulty?: Difficulty; variant?: number; seed?: string; durationMs?: number } = {},
) => {
  const { difficulty = 1, variant = 0, seed = 'a', durationMs = BASE_DURATION_MS } = options;
  return createPlunger({ difficulty, variant, durationMs, rng: createRng(seed), ...AREA });
};
const botFor = (game: ReturnType<typeof make>) => createPlungerBot(game, { x: 464, y: 120 });

describe('¡Desatasca!', () => {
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

  it('da tiempo a un ritmo tranquilo, sin ser un bot', () => {
    // Dos bombeos y medio por segundo, tras medio segundo de enterarse.
    for (const difficulty of [1, 2] as const) {
      for (let i = 0; i < 20; i++) {
        const game = make({ difficulty, variant: i % 2, seed: `h${i}` });
        const hand = handOn(game);
        game.update(500);
        hand.down({ x: 400, y: 100 });
        while (!game.result) {
          hand.move({ x: 400, y: 100 + STROKE });
          game.update(200);
          hand.move({ x: 400, y: 100 });
          game.update(200);
        }
        expect(game.result, `nivel ${difficulty}, ${i}`).toMatchObject({ success: true });
      }
    }
  });

  it('un golpe corto no cuenta, y cuenta al volver arriba', () => {
    const game = make();
    const hand = handOn(game);
    hand.down({ x: 400, y: 100 });
    hand.move({ x: 400, y: 100 + STROKE - 5 });
    hand.move({ x: 400, y: 100 });
    expect(game.pumps).toBe(0);
    hand.move({ x: 400, y: 100 + STROKE });
    expect(game.pumps).toBe(0);
    hand.move({ x: 400, y: 100 });
    expect(game.pumps).toBe(1);
    expect(game.progress).toBeGreaterThan(0);
  });

  it('si se para, el atasco se vuelve a hundir', () => {
    const game = make();
    const hand = handOn(game);
    hand.down({ x: 400, y: 100 });
    hand.move({ x: 400, y: 100 + STROKE });
    hand.move({ x: 400, y: 100 });
    const { progress } = game;
    game.update(600);
    expect(game.progress).toBeLessThan(progress);
  });

  it('solo el enano se agarra', () => {
    const tugs = VARIANTS.map((_, variant) => {
      const game = make({ variant });
      const hand = handOn(game);
      hand.down({ x: 400, y: 100 });
      while (!game.result) {
        hand.move({ x: 400, y: 100 + STROKE });
        game.update(250);
        hand.move({ x: 400, y: 100 });
        game.update(250);
      }
      return game.tugs;
    });
    expect(tugs[0]).toBe(0);
    expect(tugs[1]).toBeGreaterThan(0);
  });
});
