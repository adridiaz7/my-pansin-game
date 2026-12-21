import { describe, expect, it } from 'vitest';
import { moodEffects, SMOKE_FRAMES } from './moodEffects';

const samples = Array.from({ length: 400 }, (_, i) => i * 17);
const valuesOf = <T>(pick: (time: number) => T) => new Set(samples.map(pick));

describe('efectos de cada estado', () => {
  it('tranquilo: solo respira, moviendo píxeles enteros y nunca hacia arriba', () => {
    for (const time of samples) {
      expect(moodEffects('calm', time)).toMatchObject({
        offsetX: 0,
        brows: 'none',
        mouth: 'none',
        flush: false,
        sweatDrop: null,
        smokeFrame: null,
      });
    }
    expect(valuesOf((t) => moodEffects('calm', t).offsetY)).toEqual(new Set([0, 1]));
  });

  it('alterado: cejas fruncidas, boca triste, sudor y leve temblor, sin rojez ni humo', () => {
    for (const time of samples) {
      const effects = moodEffects('upset', time);
      expect(effects).toMatchObject({ brows: 'frown', mouth: 'sad', flush: false });
      expect(effects.sweatDrop).not.toBeNull();
      expect(effects.smokeFrame).toBeNull();
    }
    expect(valuesOf((t) => moodEffects('upset', t).offsetX)).toEqual(new Set([-1, 0, 1]));
  });

  it('enfadado: cejas gruesas, grito, piel roja, sacudidas y humo, sin gota', () => {
    for (const time of samples) {
      const effects = moodEffects('angry', time);
      expect(effects).toMatchObject({ brows: 'furious', flush: true, sweatDrop: null });
      expect(effects.offsetY).toBeGreaterThanOrEqual(0);
    }
    expect(valuesOf((t) => moodEffects('angry', t).mouth)).toEqual(new Set(['shout', 'shoutWide']));
    expect(valuesOf((t) => moodEffects('angry', t).smokeFrame).size).toBe(SMOKE_FRAMES);
    expect(valuesOf((t) => moodEffects('angry', t).offsetX)).toEqual(new Set([-1, 0, 1]));
  });
});
