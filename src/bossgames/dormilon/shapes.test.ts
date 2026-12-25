import { describe, expect, it } from 'vitest';
import { BODIES, PARTS } from './logic';
import { BODY_ART, boundsOf, covers, dreamShapes, partShapes, raster } from './shapes';

const cells = (things: Parameters<typeof dreamShapes>[0]) =>
  new Set(raster(dreamShapes(things), 6).map(({ x, y }) => `${x},${y}`));

/** Celdas en común entre las dos siluetas, de 0 a 1. */
const overlap = (a: Set<string>, b: Set<string>) => {
  const common = [...a].filter((cell) => b.has(cell)).length;
  return common / (a.size + b.size - common);
};

describe('las siluetas', () => {
  it('caben en su caja y son grandes', () => {
    for (const body of BODIES) {
      const { left, right, top, bottom } = boundsOf(BODY_ART[body].shapes);
      expect(Math.max(-left, right, -top, bottom), body).toBeLessThanOrEqual(56);
      expect(Math.max(right - left, bottom - top), body).toBeGreaterThanOrEqual(75);
    }
  });

  it('no hay dos que se parezcan demasiado', () => {
    for (const [i, a] of BODIES.entries())
      for (const b of BODIES.slice(i + 1))
        expect(overlap(cells([a]), cells([b])), `${a} y ${b}`).toBeLessThan(0.75);
  });

  it('cada añadido se ve pegado a cualquier objeto, sin salirse de la nube', () => {
    for (const body of BODIES)
      for (const part of PARTS) {
        const alone = cells([body]);
        const mixed = cells([body, part]);
        expect(mixed.size - alone.size, `${body} con ${part}`).toBeGreaterThan(alone.size * 0.08);
        const { left, right, top, bottom } = boundsOf(dreamShapes([body, part]));
        expect(Math.max(-left, right), `${body} con ${part}`).toBeLessThanOrEqual(100);
        expect(bottom - top, `${body} con ${part}`).toBeLessThanOrEqual(140);
      }
    expect(partShapes('patas', boundsOf(BODY_ART.pez.shapes)).length).toBeGreaterThan(0);
  });

  it('ningún añadido flota suelto', () => {
    /** Los trozos separados de una silueta. */
    const pieces = (things: Parameters<typeof dreamShapes>[0]) => {
      const left = new Set(
        raster(dreamShapes(things), 3)
          .filter(({ fill }) => fill > 0.3)
          .map(({ x, y }) => `${x},${y}`),
      );
      let count = 0;
      for (const first of left) {
        count++;
        const queue = [first];
        left.delete(first);
        for (const cell of queue) {
          const [x, y] = cell.split(',').map(Number) as [number, number];
          for (const dx of [-3, 0, 3])
            for (const dy of [-3, 0, 3]) {
              const next = `${x + dx},${y + dy}`;
              if (left.delete(next)) queue.push(next);
            }
        }
      }
      return count;
    };
    for (const body of BODIES)
      for (const part of PARTS)
        expect(pieces([body, part]), `${body} con ${part}`).toBe(pieces([body]));
  });

  it('un recorte hace agujero', () => {
    const shapes = BODY_ART.llave.shapes;
    const hole = shapes.find((shape) => shape.cut)!;
    expect(hole.kind).toBe('circle');
    if (hole.kind === 'circle') expect(covers(shapes, hole.x, hole.y)).toBe(false);
  });
});
