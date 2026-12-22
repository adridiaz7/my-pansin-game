import { describe, expect, it } from 'vitest';
import { moodEffects, SMOKE_FRAMES, SWEAT_STEPS } from './moodEffects';

const samples = Array.from({ length: 400 }, (_, i) => i * 17);
const valuesOf = <T>(pick: (time: number) => T) => new Set(samples.map(pick));

describe('efectos de cada estado', () => {
  it('tranquilo: solo respira', () => {
    for (const time of samples) {
      expect(moodEffects('calm', time)).toMatchObject({
        offsetX: 0,
        sweatDrop: null,
        smokeFrame: null,
      });
    }
  });

  it.each([
    ['calm', 2600],
    ['upset', 1400],
  ] as const)('%s: respira con una onda suave de 1 px y periodo de %i ms', (mood, period) => {
    const offset = (time: number) => moodEffects(mood, time).offsetY;
    expect(offset(0)).toBe(0);
    expect(offset(period / 4)).toBeCloseTo(0.5);
    expect(offset(period / 2)).toBeCloseTo(1);
    expect(offset(period)).toBeCloseTo(0);
    // Sin saltos: en un fotograma se mueve una fracción de píxel.
    for (let time = 0; time < period * 2; time += 16) {
      expect(Math.abs(offset(time + 16) - offset(time))).toBeLessThan(0.1);
    }
  });

  it('alterado: sudor y leve temblor a saltos, sin humo', () => {
    for (const time of samples) {
      const effects = moodEffects('upset', time);
      expect(effects.sweatDrop).not.toBeNull();
      expect(effects.smokeFrame).toBeNull();
    }
    expect(valuesOf((t) => moodEffects('upset', t).offsetX)).toEqual(new Set([-1, 0, 1]));
    expect(valuesOf((t) => moodEffects('upset', t).sweatDrop).size).toBe(SWEAT_STEPS);
  });

  it('enfadado: sacudidas a saltos y humo, sin gota', () => {
    for (const time of samples) {
      expect(moodEffects('angry', time).sweatDrop).toBeNull();
    }
    expect(valuesOf((t) => moodEffects('angry', t).smokeFrame).size).toBe(SMOKE_FRAMES);
    expect(valuesOf((t) => moodEffects('angry', t).offsetX)).toEqual(new Set([-1, 0, 1]));
    expect(valuesOf((t) => moodEffects('angry', t).offsetY)).toEqual(new Set([0, 1]));
  });

  it('ningún estado levanta al cliente: su base no asoma sobre el mostrador', () => {
    for (const mood of ['calm', 'upset', 'angry'] as const) {
      for (const time of samples) {
        expect(moodEffects(mood, time).offsetY).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
