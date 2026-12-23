import { describe, expect, it } from 'vitest';
import { SLOT_X } from '../shop/queueLayout';
import { CLIENT_SPRITE } from '../client/clientArt';
import { COUNTER_TOP } from '../../config';
import { ROLL, REPUTATION_ROLL, paperRadius, rollLevel } from './reputationRoll';

describe('el rollo de la reputación', () => {
  it('con la reputación entera está gordo, y a cero solo queda el cartón', () => {
    expect(paperRadius(1)).toBe(ROLL.full);
    expect(paperRadius(0)).toBe(ROLL.core);
  });

  it('se gasta poco a poco, y con cualquier resto de reputación aún se ve papel', () => {
    const radii = [0, 0.01, 0.25, 0.5, 0.75, 1].map(paperRadius);
    expect(radii).toEqual([...radii].sort((a, b) => a - b));
    expect(paperRadius(0.01)).toBeGreaterThanOrEqual(ROLL.core + 2);
  });

  it('no se sale de sus límites', () => {
    expect(paperRadius(2)).toBe(ROLL.full);
    expect(paperRadius(-1)).toBe(ROLL.core);
  });

  it('avisa cuando queda poco', () => {
    expect(rollLevel(0.6)).toBe('fine');
    expect(rollLevel(0.25)).toBe('low');
    expect(rollLevel(0)).toBe('low');
  });

  it('cabe en la pared, a la izquierda del cliente atendido', () => {
    const { x, y } = REPUTATION_ROLL;
    expect(x - ROLL.full).toBeGreaterThanOrEqual(0);
    expect(x + ROLL.full).toBeLessThan(SLOT_X[0]! - CLIENT_SPRITE.width / 2);
    expect(y + ROLL.full).toBeLessThan(COUNTER_TOP.normal);
  });
});
