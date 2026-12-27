import { describe, expect, it } from 'vitest';
import { BLACKOUT, DAY, DWARFS, RUSH, SURPRISES } from '../config';
import { createAgenda } from './dayEvents';
import { createRng } from './rng';

const { durationMs } = DAY;
const agenda = (options: object, seed = 'a') =>
  createAgenda({ durationMs, rng: createRng(seed), ...options });

describe('la agenda del día', () => {
  it('un día normal no tiene sucesos', () => {
    expect(agenda({})).toEqual([]);
  });

  it('la hora punta ocupa el final y no se acaba sola', () => {
    expect(agenda({ rush: true })).toEqual([
      { kind: 'rush', fromMs: durationMs * (1 - RUSH.lastFraction), toMs: Infinity },
    ]);
  });

  it('los apagones duran lo suyo', () => {
    const events = agenda({ blackouts: 3 });
    expect(events).toHaveLength(3);
    expect(events[0]!.fromMs).toBeCloseTo(BLACKOUT.start.first * durationMs);
    expect(events[2]!.fromMs).toBeCloseTo(BLACKOUT.start.last * durationMs);
    expect(events[1]!.fromMs).toBeGreaterThan(events[0]!.toMs);
    expect(events[2]!.toMs).toBeLessThan(durationMs);
    for (const { fromMs, toMs } of events) {
      expect(toMs - fromMs).toBeCloseTo(BLACKOUT.lengthFraction * durationMs);
    }
  });

  it('los pedos sísmicos caen por sorpresa, dentro de su tramo y sin pisarse', () => {
    const starts = new Set<number>();
    for (let i = 0; i < 50; i++) {
      const events = agenda({ quakes: 2 }, `s${i}`);
      expect(events).toHaveLength(2);
      expect(events[0]!.fromMs).toBeGreaterThanOrEqual(SURPRISES.min * durationMs);
      expect(events[1]!.toMs).toBeLessThanOrEqual(SURPRISES.max * durationMs + 1);
      expect(events[1]!.fromMs).toBeGreaterThanOrEqual(events[0]!.toMs);
      starts.add(Math.round(events[0]!.fromMs));
    }
    expect(starts.size).toBeGreaterThan(20);
    expect(agenda({ quakes: 2 })).toEqual(agenda({ quakes: 2 }));
  });

  it('el orden de las sorpresas cambia, y con hora punta acaban antes de que empiece', () => {
    const first = new Set<string>();
    for (let i = 0; i < 50; i++) {
      const events = agenda({ quakes: 1, papers: 1, rush: true }, `s${i}`);
      expect(events.map(({ kind }) => kind).sort()).toEqual(['paper', 'quake', 'rush']);
      expect(events[2]!.kind).toBe('rush');
      expect(events[1]!.toMs).toBeLessThanOrEqual(events[2]!.fromMs + 1);
      first.add(events[0]!.kind);
    }
    expect(first.size).toBe(2);
  });

  it('los enanos entran las veces que toque, a sus horas', () => {
    for (const visits of [1, 2]) {
      const events = agenda({ dwarfs: visits });
      expect(events.map(({ kind }) => kind)).toEqual(Array(visits).fill('dwarfs'));
      events.forEach(({ fromMs }, i) => expect(fromMs).toBe(DWARFS.at[i]! * durationMs));
    }
  });

  it('con el día 7 entero caben todas las sorpresas sin pisarse, antes de la hora punta', () => {
    for (let i = 0; i < 100; i++) {
      const events = agenda({ quakes: 3, papers: 2, rush: true }, `s${i}`);
      expect(events).toHaveLength(6);
      const [rush, ...surprises] = events.reverse();
      surprises.reverse();
      expect(rush!.kind).toBe('rush');
      surprises.forEach((event, n) => {
        const limitMs = surprises[n + 1]?.fromMs ?? rush!.fromMs;
        expect(event.toMs).toBeLessThanOrEqual(limitMs + 1);
      });
    }
  });

  it('para probarlos, la hora punta y el apagón pueden durar todo el día', () => {
    expect(agenda({ rush: 'now', blackouts: 'now' })).toEqual([
      { kind: 'rush', fromMs: 0, toMs: Infinity },
      { kind: 'blackout', fromMs: 0, toMs: Infinity },
    ]);
  });
});
