import { describe, expect, it } from 'vitest';
import { STORY_DAYS } from '../config';
import { BOSS_IDS, FIRST_BOSS, bossForDay } from './bosses';

const week = (seed: string) =>
  Array.from({ length: STORY_DAYS }, (_, i) => bossForDay(seed, i + 1));
const seeds = Array.from({ length: 200 }, (_, i) => `partida-${i}`);

describe('qué jefe viene cada día', () => {
  it('el presidente abre siempre la semana', () => {
    for (const seed of seeds) expect(bossForDay(seed, 1)).toBe(FIRST_BOSS);
  });

  it('en una semana salen los siete, sin repetir', () => {
    for (const seed of seeds) expect([...week(seed)].sort()).toEqual([...BOSS_IDS].sort());
  });

  it('la misma partida da siempre el mismo orden: al continuarla no cambia el jefe', () => {
    expect(week('partida-7')).toEqual(week('partida-7'));
  });

  it('cada partida baraja a su manera, y los seis pueden salir cualquier día', () => {
    expect(new Set(seeds.map((seed) => week(seed).join())).size).toBeGreaterThan(100);
    for (let day = 2; day <= STORY_DAYS; day++) {
      expect(new Set(seeds.map((seed) => bossForDay(seed, day))).size, `día ${day}`).toBe(6);
    }
  });

  it('un día que no existe es un error', () => {
    for (const day of [0, -1, 1.5, STORY_DAYS + 1]) {
      expect(() => bossForDay('x', day)).toThrow(RangeError);
    }
  });
});
