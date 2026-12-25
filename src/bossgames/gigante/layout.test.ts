import { describe, expect, it } from 'vitest';
import { BOLTS, bugAt, knobAt, pigeonAt, REACH, returned, RUNES } from './layout';

/** La mesa. */
const inside = ({ x, y }: { x: number; y: number }) => x >= 312 && x <= 944 && y >= 136 && y <= 524;
const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

describe('dónde va cada cosa', () => {
  it('el bicho no se sale de la mesa', () => {
    for (let id = 1; id < 20; id++)
      for (let ms = 0; ms < 8_000; ms += 50) expect(inside(bugAt(ms, id))).toBe(true);
  });

  it('las runas no se tocan entre sí', () => {
    for (const [i, a] of RUNES.entries())
      for (const b of RUNES.slice(i + 1)) expect(distance(a, b)).toBeGreaterThan(REACH.rune * 2);
  });

  it('el cerrojo no pasa de sus topes', () => {
    expect(knobAt(0, -1).x).toBe(BOLTS.x);
    expect(knobAt(0, 2).x).toBe(BOLTS.x + BOLTS.travel);
  });

  it('la paloma vuela por la mesa, y se devuelve soltándola hacia la izquierda', () => {
    for (let t = 0; t <= 1; t += 0.05) expect(inside(pigeonAt(t))).toBe(true);
    const from = pigeonAt(0.5);
    expect(returned(from, { x: from.x - 60, y: from.y + 30 })).toBe(true);
    expect(returned(from, { x: from.x + 60, y: from.y })).toBe(false);
    expect(returned(from, from)).toBe(false);
  });
});
