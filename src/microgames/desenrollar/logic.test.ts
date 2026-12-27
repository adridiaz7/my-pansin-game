import { describe, expect, it } from 'vitest';
import { AREA, casesOf, FRAME_MS, handOn, playOut } from '../botHand.testkit';
import type { Difficulty } from '../types';
import { createRollBot } from './bot';
import { BASE_DURATION_MS, createRoll, VARIANTS } from './logic';

const make = (options: { difficulty?: Difficulty; variant?: number; durationMs?: number } = {}) => {
  const { difficulty = 1, variant = 0, durationMs = BASE_DURATION_MS } = options;
  return createRoll({ difficulty, variant, durationMs, ...AREA });
};
const botFor = (game: ReturnType<typeof make>) => createRollBot(game);

describe('¡Desenrolla!', () => {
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

  it('demasiado deprisa se rompe, y volver a ir despacio lo destensa', () => {
    const game = make();
    const hand = handOn(game);
    let angle = 0;
    const spin = (rate: number, frames: number) => {
      for (let i = 0; i < frames; i++) {
        angle += (rate * Math.PI * 2 * FRAME_MS) / 1000;
        const at = {
          x: game.center.x + Math.cos(angle) * 80,
          y: game.center.y + Math.sin(angle) * 80,
        };
        if (hand.at) hand.move(at);
        else hand.down(at);
        game.update(FRAME_MS);
      }
    };
    spin(game.maxRate * 1.6, 14);
    expect(game.strain).toBeGreaterThan(0);
    spin(game.maxRate * 0.3, 40);
    expect(game.strain).toBe(0);
    spin(game.maxRate * 2.2, 60);
    expect(game.ripped).toBe(true);
    expect(game.result).toMatchObject({ success: false });
  });

  it('da igual el sentido, pero deshacer lo girado lo vuelve a enrollar', () => {
    for (const side of [1, -1]) {
      const game = make();
      const hand = handOn(game);
      const at = (turns: number) => ({
        x: game.center.x + Math.cos(turns * Math.PI * 2) * 80,
        y: game.center.y + Math.sin(turns * Math.PI * 2) * 80,
      });
      hand.down(at(0));
      for (let i = 1; i <= 20; i++) {
        hand.move(at((side * i) / 20));
        game.update(50);
      }
      expect(game.turned).toBeCloseTo(side);
      const { progress } = game;
      for (let i = 19; i >= 10; i--) {
        hand.move(at((side * i) / 20));
        game.update(50);
      }
      expect(game.progress).toBeLessThan(progress);
    }
  });

  it('el de una capa aguanta menos', () => {
    expect(make({ variant: 1 }).maxRate).toBeLessThan(make().maxRate);
  });
});
