import { describe, expect, it } from 'vitest';
import { chickAt, MOUTH_Y, PAN, sweepZone, sweptLength } from './layout';
import { FRIED } from './logic';

const zone = sweepZone(600);

describe('el barrido', () => {
  it('cuenta solo lo que pasa por encima del cubo', () => {
    expect(sweptLength({ x: 400, y: 420 }, { x: 800, y: 420 }, zone)).toBeCloseTo(zone.width);
    expect(sweptLength({ x: 560, y: 420 }, { x: 620, y: 420 }, zone)).toBeCloseTo(60);
    expect(sweptLength({ x: 400, y: 200 }, { x: 800, y: 200 }, zone)).toBe(0);
    expect(sweptLength({ x: 600, y: 420 }, { x: 600, y: 420 }, zone)).toBe(0);
  });

  it('con 3 o 4 barridos generosos queda limpio', () => {
    const sweep = sweptLength({ x: 520, y: 430 }, { x: 680, y: 430 }, zone);
    expect(Math.ceil(FRIED.sweepPx / sweep)).toBeGreaterThanOrEqual(3);
    expect(Math.ceil(FRIED.sweepPx / sweep)).toBeLessThanOrEqual(4);
  });
});

describe('el vuelo', () => {
  it('sale de la sartén, acaba en la boca del cubo y no se va por arriba de la mesa', () => {
    expect(chickAt(PAN.x, 0).y).toBe(PAN.y);
    expect(chickAt(700, 1).y).toBe(MOUTH_Y);
    expect(chickAt(550, 0.5).y).toBeGreaterThan(190);
    expect(chickAt(550, 0.5).y).toBeLessThan(260);
  });
});
