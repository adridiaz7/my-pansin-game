import { describe, expect, it } from 'vitest';
import { GOOFY_EFFECTS } from './goofySfx';
import { renderLayers } from './layers';
import { findEffect } from './sfx';

const RATE = 22_050;
const variants = GOOFY_EFFECTS.flatMap(({ variantes }) => variantes);

describe('catálogo de efectos de dibujos animados', () => {
  it('cada uno sustituye a un efecto del juego y trae tres variantes con id propio', () => {
    for (const { id, variantes } of GOOFY_EFFECTS) {
      expect(findEffect(id), id).toBeDefined();
      expect(variantes, id).toHaveLength(3);
    }
    expect(new Set(variants.map(({ id }) => id)).size).toBe(variants.length);
  });

  it.each(variants.map((variant) => [variant.id, variant] as const))(
    '%s: suena enseguida, a su volumen y sin alargarse',
    (_id, { sound }) => {
      const samples = renderLayers(sound, RATE);
      const peak = samples.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
      expect(peak).toBeCloseTo(sound.volume, 2);
      expect(samples.length / RATE).toBeLessThan(3);
      // Un efecto que tarda en oírse parece que llega tarde.
      const first = samples.findIndex((value) => Math.abs(value) > sound.volume * 0.05);
      expect(first / RATE).toBeLessThan(0.12);
    },
  );
});
