import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PRODUCT_IDS } from '../../core/recipes';

describe('imágenes del bocadillo', () => {
  it.each(PRODUCT_IDS)('%s tiene su imagen', (product) => {
    expect(existsSync(`assets/sprites/producto_${product}.webp`)).toBe(true);
  });
});
