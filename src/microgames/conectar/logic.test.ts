import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import { AREA, casesOf, playOut } from '../botHand.testkit';
import type { Difficulty } from '../types';
import { createPlumbingBot } from './bot';
import { BASE_DURATION_MS, createPlumbing, VARIANTS, fits } from './logic';

const make = (
  options: { difficulty?: Difficulty; variant?: number; seed?: string; durationMs?: number } = {},
) => {
  const { difficulty = 1, variant = 0, seed = 'a', durationMs = BASE_DURATION_MS } = options;
  return createPlumbing({ difficulty, variant, durationMs, rng: createRng(seed), ...AREA });
};
const botFor = (game: ReturnType<typeof make>) => createPlumbingBot(game);

describe('¡Conecta!', () => {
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

  it('si llega a un tramo mal puesto se sale por ahí, y antes de acabar el tiempo', () => {
    const game = make();
    const result = playOut(game);
    expect(game.spilled).toBe(0);
    expect(result.timeLeftMs).toBeGreaterThan(0);
  });

  it('siempre hay camino, y al empezar todos los tramos están mal', () => {
    for (const options of casesOf(BASE_DURATION_MS, 2)) {
      const { pipes, startRow, endRow, cols } = make(options);
      expect(pipes.some(fits)).toBe(false);
      expect(pipes[0]).toMatchObject({ col: 0, row: startRow });
      expect(pipes.at(-1)).toMatchObject({ col: cols - 1, row: endRow });
      for (let i = 1; i < pipes.length; i++) {
        const [a, b] = [pipes[i - 1]!, pipes[i]!];
        expect(Math.abs(a.col - b.col) + Math.abs(a.row - b.row)).toBe(1);
        // Por donde sale uno, entra el otro.
        expect((a.joins[1] + 2) % 4).toBe(b.joins[0]);
      }
    }
  });

  it('cuatro toques dejan un tramo como estaba, y fuera de las tuberías no pasa nada', () => {
    const game = make();
    const { turns } = game.pipes[0]!;
    for (let i = 0; i < 4; i++) game.press(game.centerOf(game.pipes[0]!));
    expect(game.pipes[0]!.turns).toBe(turns);
    game.press({ x: 5, y: 5 });
    expect(game.turnsMade).toBe(4);
  });

  it('la floja se gira sola una vez y se arregla con un toque', () => {
    const game = make({ variant: 1 });
    const pipe = game.pipes[game.looseId!]!;
    while (!fits(pipe)) game.press(game.centerOf(pipe));
    game.update(600);
    expect(game.slipped).toBe(true);
    expect(fits(pipe)).toBe(false);
    game.press(game.centerOf(pipe));
    game.update(600);
    expect(fits(pipe)).toBe(true);
  });
});
