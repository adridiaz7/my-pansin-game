import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import { AREA, casesOf, FRAME_MS, playOut } from '../botHand.testkit';
import type { Difficulty } from '../types';
import { createChoirBot } from './bot';
import { BASE_DURATION_MS, createChoir, VARIANTS } from './logic';

const make = (
  options: { difficulty?: Difficulty; variant?: number; seed?: string; durationMs?: number } = {},
) => {
  const { difficulty = 1, variant = 0, seed = 'a', durationMs = BASE_DURATION_MS } = options;
  return createChoir({ difficulty, variant, durationMs, rng: createRng(seed), ...AREA });
};
const botFor = (game: ReturnType<typeof make>) => createChoirBot(game, AREA.width, AREA.height);

describe('¡Repite!', () => {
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

  it('mientras cantan no se puede tocar, ni para bien ni para mal', () => {
    const game = make();
    for (let i = 0; i < 4; i++) game.press({ x: 100 + i * 232, y: 200 });
    expect([game.sung, game.mistakes]).toEqual([0, 0]);
  });

  it('perdona los fallos de cada nivel y ni uno más', () => {
    for (const difficulty of [1, 2, 3] as const) {
      const game = make({ difficulty });
      while (game.phase !== 'answer') game.update(FRAME_MS);
      const wrong = [0, 1, 2, 3].find((butt) => butt !== game.song[0])!;
      for (let i = 0; i <= game.maxMistakes; i++) {
        expect(game.result).toBeUndefined();
        game.press({ x: (wrong + 0.5) * 232, y: 200 });
      }
      expect(game.result).toMatchObject({ success: false });
    }
  });

  it('nunca repite la misma nota seguida', () => {
    for (let i = 0; i < 100; i++) {
      const { song } = make({ difficulty: 3, seed: `n${i}` });
      song.forEach((note, at) => expect(note).not.toBe(song[at + 1]));
    }
  });

  it('en la segunda variante dos se cambian el sitio, y cada uno sigue siendo quien era', () => {
    const game = make({ variant: 1 });
    while (game.phase !== 'answer') game.update(FRAME_MS);
    const places = [0, 1, 2, 3].map((butt) => Math.round(game.placeOf(butt)));
    expect(places.filter((place, butt) => place !== butt)).toHaveLength(2);
    expect([...places].sort()).toEqual([0, 1, 2, 3]);
    expect(places[game.mover!]).not.toBe(game.mover);
  });
});
