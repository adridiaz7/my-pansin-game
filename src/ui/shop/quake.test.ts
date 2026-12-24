import { describe, expect, it } from 'vitest';
import { QUAKE } from '../../config';
import { quakeOffset } from './quake';

const STILL = { x: 0, y: 0 };

describe('el temblor', () => {
  it('avisa antes de sacudir, y al acabar deja todo en su sitio', () => {
    expect(quakeOffset(0)).toEqual(STILL);
    expect(quakeOffset(QUAKE.warnMs)).toEqual(STILL);
    expect(quakeOffset(QUAKE.totalMs)).toEqual(STILL);
    expect(quakeOffset(Infinity)).toEqual(STILL);
  });

  it('sacude hacia los dos lados sin pasarse de su amplitud', () => {
    const xs: number[] = [];
    for (let ms = QUAKE.warnMs; ms < QUAKE.totalMs; ms += 16) {
      const { x, y } = quakeOffset(ms);
      expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThanOrEqual(QUAKE.amplitude);
      xs.push(x);
    }
    expect(Math.max(...xs)).toBeGreaterThan(QUAKE.amplitude / 2);
    expect(Math.min(...xs)).toBeLessThan(-QUAKE.amplitude / 2);
  });
});
