import { describe, expect, it } from 'vitest';
import { createRng } from '../../core/rng';
import { isInside } from '../../ui/coords';
import { ORDER, partAt, PARTS } from './layout';
import { AREA, FINALE_SHAPE, LEARN_SHAPES, placeShape, SPACING, TWIST_SHAPES } from './shapes';

/** La mesa del jefe. */
const TABLE = { x: 312, y: 136, width: 632, height: 388 };
const NAMES = [...LEARN_SHAPES, ...TWIST_SHAPES, FINALE_SHAPE];

describe('las siluetas', () => {
  it('son diez distintas y caben donde se dibuja, en cualquier sitio y tamaño', () => {
    expect(new Set(NAMES).size).toBe(10);
    const rng = createRng('sitios');
    for (const name of NAMES) {
      for (let i = 0; i < 40; i++) {
        for (const { x, y } of placeShape(name, rng).dots) {
          expect(x).toBeGreaterThanOrEqual(AREA.x - 0.01);
          expect(x).toBeLessThanOrEqual(AREA.x + AREA.width + 0.01);
          expect(y).toBeGreaterThanOrEqual(AREA.y - 0.01);
          expect(y).toBeLessThanOrEqual(AREA.y + AREA.height + 0.01);
        }
      }
    }
  });

  it('los puntos van seguidos', () => {
    for (const name of NAMES) {
      const { dots } = placeShape(name, createRng(name));
      for (let i = 1; i < dots.length; i++) {
        const gap = Math.hypot(dots[i]!.x - dots[i - 1]!.x, dots[i]!.y - dots[i - 1]!.y);
        expect(gap).toBeLessThanOrEqual(SPACING + 0.01);
      }
    }
  });
});

describe('el pedido', () => {
  it('tiene siete partes, todas en su columna y fuera de donde se dibuja', () => {
    expect(PARTS).toHaveLength(7);
    for (const part of PARTS) expect(isInside(partAt(part), ORDER)).toBe(true);
    expect(AREA.x + AREA.width).toBeLessThan(ORDER.x);
    expect(isInside(ORDER, TABLE)).toBe(true);
    expect(isInside(AREA, TABLE)).toBe(true);
  });
});
