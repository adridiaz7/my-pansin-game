import { describe, expect, it } from 'vitest';
import { REVEAL, SMELL, smellAt, WANDER_BOUNDS, wanderAt } from './gasPath';

describe('la nube', () => {
  it('pulula por todo el mostrador sin salirse de él', () => {
    const { left, right, top, bottom } = WANDER_BOUNDS;
    const xs: number[] = [];
    const ys: number[] = [];
    for (let ms = 0; ms < 120_000; ms += 100) {
      const { x, y } = wanderAt(ms);
      xs.push(x);
      ys.push(y);
    }
    expect(Math.min(...xs)).toBeGreaterThan(left);
    expect(Math.max(...xs)).toBeLessThan(right);
    expect(Math.min(...ys)).toBeGreaterThan(top);
    expect(Math.max(...ys)).toBeLessThan(bottom);
    // No se queda en un rincón.
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(600);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(250);
  });

  it('al oler el bocata se para, lo ronda y acaba donde sale Ventosín', () => {
    const from = wanderAt(4_321);
    expect(smellAt(600, from)).toMatchObject({ x: from.x, y: from.y });
    for (let ms = SMELL.dash; ms < SMELL.back; ms += 50) {
      const { x, y } = smellAt(ms, from);
      expect(Math.hypot(x - 289, y - 84)).toBeLessThan(140);
    }
    expect(smellAt(SMELL.ends, from)).toEqual(REVEAL);
  });
});
