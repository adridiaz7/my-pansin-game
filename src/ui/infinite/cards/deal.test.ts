import { describe, expect, it } from 'vitest';
import { DEAL, dealtAt, turnOf } from './deal';

describe('las cartas del panel llegan cerradas y se giran', () => {
  it('al principio se ven todas por detrás', () => {
    for (const i of [0, 1, 2]) expect(turnOf(DEAL.waits, i)).toBe(0);
  });

  it('se giran de izquierda a derecha, una detrás de otra', () => {
    const ms = DEAL.waits + DEAL.gap;
    expect(turnOf(ms, 0)).toBeGreaterThan(0);
    expect(turnOf(ms, 1)).toBe(0);
  });

  it('están repartidas justo cuando acaba de girarse la última', () => {
    expect(turnOf(dealtAt(3) - 1, 2)).toBeLessThan(1);
    expect(turnOf(dealtAt(3), 2)).toBe(1);
  });

  it('no hace esperar: con tres cartas, menos de un segundo y medio', () => {
    expect(dealtAt(3)).toBeLessThan(1_500);
  });
});
