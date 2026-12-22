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

  it('el tiempo que sobra al cambiar de fase pasa a la siguiente', () => {
    const enOneGo = createClientCycle(PATIENCE);
    // Paciencia entera más los 900 ms de hundirse: ya no se ve.
    enOneGo.advance(PATIENCE + 900);
    expect(enOneGo.phase).toBe('gone');
    // Lo que queda de la vuelta (600 + 700 ms) y 1000 ms de paciencia nueva.
    enOneGo.advance(600 + 700 + 1000);
    expect(enOneGo.phase).toBe('waiting');
    expect(enOneGo.ratio).toBeCloseTo(0.9);
  });
});

describe('movimiento del ciclo', () => {
  it('se hunde y vuelve sin saltos, sin redondear a píxeles', () => {
    const cycle = createClientCycle(PATIENCE);
    cycle.advance(PATIENCE);
    const frameMs = 16;
    let { drop, swayX } = cycle;
    const drops = new Set<number>();
    while (cycle.phase !== 'gone') {
      cycle.advance(frameMs);
      // Alto del sprite: menos de 8 px de juego por fotograma.
      expect(Math.abs(cycle.drop - drop) * 108).toBeLessThan(8);
      if (cycle.phase === 'leaving') expect(Math.abs(cycle.swayX - swayX)).toBeLessThan(1);
      ({ drop, swayX } = cycle);
      drops.add(drop);
    }
    expect(drops.size).toBeGreaterThan(30);
  });
});
