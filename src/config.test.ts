import { describe, expect, it } from 'vitest';
import { GAME_HEIGHT, GAME_WIDTH } from './config';

describe('resolución interna', () => {
  it('mantiene la proporción 16:9', () => {
    expect(GAME_WIDTH / GAME_HEIGHT).toBeCloseTo(16 / 9);
  });

  it('se escala a 1920×1080 con un factor entero', () => {
    expect(Number.isInteger(1920 / GAME_WIDTH)).toBe(true);
    expect(1080 / GAME_HEIGHT).toBe(1920 / GAME_WIDTH);
  });
});
