import { describe, expect, it } from 'vitest';
import { PRODUCT_IDS } from '../../core/recipes';

const images = Object.keys(import.meta.glob('../../../assets/sprites/producto_*.webp'));

describe('imágenes del bocadillo', () => {
  it.each(PRODUCT_IDS)('%s tiene su imagen', (product) => {
    expect(images).toContain(`../../../assets/sprites/producto_${product}.webp`);
  });
});
