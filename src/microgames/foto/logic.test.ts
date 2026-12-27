import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import { AREA, casesOf, FRAME_MS, playOut } from '../botHand.testkit';
import type { Difficulty } from '../types';
import { createPhotoBot } from './bot';
import { BASE_DURATION_MS, createPhoto, VARIANTS, FLASH_MS, LEVELS } from './logic';

const make = (
  options: { difficulty?: Difficulty; variant?: number; seed?: string; durationMs?: number } = {},
) => {
  const { difficulty = 1, variant = 0, seed = 'a', durationMs = BASE_DURATION_MS } = options;
  return createPhoto({ difficulty, variant, durationMs, rng: createRng(seed), ...AREA });
};
const botFor = (game: ReturnType<typeof make>) => createPhotoBot(game, { x: 464, y: 200 });

describe('¡Foto!', () => {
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

  it('disparar cuando alguno sale mal gasta carrete, y sin carrete se pierde', () => {
    const game = make();
    const { filmLeft } = game;
    for (let i = 0; i < filmLeft; i++) {
      while (game.good) game.update(FRAME_MS);
      game.press();
      expect(game.filmLeft).toBe(filmLeft - i - 1);
      // Con el flash aún encendido no dispara.
      game.press();
      expect(game.filmLeft).toBe(filmLeft - i - 1);
      if (!game.result) game.update(FLASH_MS);
    }
    expect(game.result).toMatchObject({ success: false });
  });

  it('las ocasiones buenas son las del nivel y duran lo que dice', () => {
    for (const { difficulty, variant, seed, durationMs } of casesOf(BASE_DURATION_MS, 2)) {
      const { moments } = make({ difficulty, variant, seed, durationMs });
      const good = moments.filter((m) => !m.intruder && m.poses.every((pose) => pose === 'ok'));
      expect(good).toHaveLength(LEVELS[difficulty].windows);
      for (const { fromMs, toMs } of good) {
        expect(toMs - fromMs).toBeCloseTo(durationMs * LEVELS[difficulty].open);
      }
    }
  });

  it('con Pansin colado, los tres posan bien pero la foto no vale', () => {
    const game = make({ variant: 1 });
    while (!game.now.intruder) game.update(FRAME_MS);
    expect(game.now.poses.every((pose) => pose === 'ok')).toBe(true);
    expect(game.good).toBe(false);
  });
});
