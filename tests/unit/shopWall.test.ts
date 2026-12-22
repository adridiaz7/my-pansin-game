import sharp from 'sharp';
import { expect, it } from 'vitest';
import { COUNTER_TOP, MAX_GAME_WIDTH, RENDER_SCALE } from '../../src/config';

it('la pared cubre el ancho máximo y llega al mostrador también en hora punta, sin ampliarse', async () => {
  const { width, height } = await sharp('assets/backgrounds/tienda_pared.webp').metadata();
  expect(width).toBe(MAX_GAME_WIDTH * RENDER_SCALE);
  expect(height).toBeGreaterThanOrEqual(COUNTER_TOP.rush * RENDER_SCALE);
});
