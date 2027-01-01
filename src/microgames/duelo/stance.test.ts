import { describe, expect, it } from 'vitest';
import { LINES } from './logic';
import { mouthOf, pin, strikeOf, turn } from './stance';

describe('las poses del jefe', () => {
  it('al golpear, el láser sale justo del principio de la línea y la sigue', () => {
    for (const line of LINES) {
      const mouth = mouthOf(strikeOf(line, 0.9));
      expect(mouth.x).toBeCloseTo(line.x);
      expect(mouth.y).toBeCloseTo(line.y);
      expect(Math.abs(turn(mouth.angle, line.angle))).toBeLessThan(0.05);
    }
  });

  it('se gira por el camino corto y nunca se tumba', () => {
    expect(turn(3, -3)).toBeCloseTo(2 * Math.PI - 6);
    const body = pin('guardia', false, { x: 0, y: 0, angle: Math.PI / 2 }, 1);
    expect(Math.abs(body.rotation)).toBeLessThanOrEqual(0.5);
  });
});
