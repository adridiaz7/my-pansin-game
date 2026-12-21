import { describe, expect, it } from 'vitest';
import { createClientCycle, type ClientCycle, type ClientPhase } from './clientCycle';

const PATIENCE = 10_000;
const STEP = 20;

/** Avanza hasta que empiece la fase pedida y devuelve los hundimientos vistos por el camino. */
function until(cycle: ClientCycle, phase: ClientPhase): number[] {
  const drops: number[] = [];
  for (let i = 0; i < 2000 && cycle.phase !== phase; i++) {
    cycle.advance(STEP);
    drops.push(cycle.drop);
  }
  expect(cycle.phase).toBe(phase);
  return drops;
}

describe('ciclo del cliente de prueba', () => {
  it('pasa por los tres estados en orden mientras espera', () => {
    const cycle = createClientCycle(PATIENCE);
    const moods = [cycle.mood];
    for (let i = 0; i < 2000 && cycle.phase === 'waiting'; i++) {
      cycle.advance(STEP);
      if (cycle.mood !== moods.at(-1)) moods.push(cycle.mood);
    }
    expect(moods).toEqual(['calm', 'upset', 'angry']);
  });

  it('al agotarse se hunde del todo y vuelve con la paciencia llena', () => {
    const cycle = createClientCycle(PATIENCE);
    cycle.advance(PATIENCE);
    expect(cycle.phase).toBe('leaving');
    expect(cycle.mood).toBe('angry');
    until(cycle, 'gone');
    expect(cycle.drop).toBe(1);
    until(cycle, 'arriving');
    expect(cycle).toMatchObject({ mood: 'calm', ratio: 1 });
    until(cycle, 'waiting');
    expect(cycle.drop).toBe(0);
    expect(cycle.ratio).toBeGreaterThan(0.99);
  });

  it('se repite en bucle y el hundimiento no sale nunca de 0 a 1', () => {
    const cycle = createClientCycle(PATIENCE);
    for (let round = 0; round < 2; round++) {
      const drops = [...until(cycle, 'leaving'), ...until(cycle, 'waiting')];
      expect(Math.min(...drops)).toBe(0);
      expect(Math.max(...drops)).toBe(1);
    }
  });
});
