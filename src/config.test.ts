import { describe, expect, it } from 'vitest';
import { GAME_HEIGHT, GAME_WIDTH, RENDER_SCALE } from './config';

describe('resolución interna', () => {
  it('mantiene la proporción 16:9', () => {
    expect(GAME_WIDTH / GAME_HEIGHT).toBeCloseTo(16 / 9);
  });

  it('se dibuja al doble, a 1920×1080', () => {
    expect([GAME_WIDTH * RENDER_SCALE, GAME_HEIGHT * RENDER_SCALE]).toEqual([1920, 1080]);
  });
});
