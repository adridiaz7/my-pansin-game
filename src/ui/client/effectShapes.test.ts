import { describe, expect, it } from 'vitest';
import { smokePuffs, sweatShape } from './effectShapes';
import { SMOKE_FRAMES } from './moodEffects';

const frames = Array.from({ length: SMOKE_FRAMES }, (_, i) => i);
const ear = { x: 50, y: 60 };

describe('humo', () => {
  it('sale hacia fuera y hacia arriba de la oreja', () => {
    for (const direction of [-1, 1] as const) {
      for (const frame of frames) {
        for (const puff of smokePuffs({ ...ear, direction }, frame)) {
          expect((puff.x - ear.x) * direction).toBeGreaterThan(0);
          expect(puff.y).toBeLessThanOrEqual(ear.y);
        }
      }
    }
  });

  it('las bocanadas crecen al alejarse', () => {
    const puffs = smokePuffs({ ...ear, direction: 1 }, 1).sort((a, b) => a.x - b.x);
    expect(puffs).toHaveLength(3);
    expect(puffs[2]!.radius).toBeGreaterThan(puffs[0]!.radius);
  });
});

describe('gota de sudor', () => {
  const tip = { x: 90, y: 30 };

  it('acaba en punta arriba, es redonda abajo y simétrica', () => {
    const { outline } = sweatShape(tip, 0);
    expect(outline[0]).toEqual(tip);
    const xs = outline.map((p) => p.x);
    expect(tip.x - Math.min(...xs)).toBeCloseTo(Math.max(...xs) - tip.x);
    for (const point of outline) expect(point.y).toBeGreaterThanOrEqual(tip.y);
  });

  it('resbala hacia abajo y el brillo queda dentro', () => {
    const still = sweatShape(tip, 0);
    const slid = sweatShape(tip, 3);
    expect(slid.outline[0]).toEqual({ x: tip.x, y: tip.y + 3 });
    expect(slid.shine.y - still.shine.y).toBe(3);
    const bottom = Math.max(...still.outline.map((p) => p.y));
    expect(still.shine.y).toBeGreaterThan(tip.y);
    expect(still.shine.y).toBeLessThan(bottom);
  });
});
