import { describe, expect, it } from 'vitest';
import { STORY_DAYS, UNLOCK_DAY } from '../config';
import { INCIDENT_IDS } from './incidents';
import { PRODUCT_IDS } from './recipes';
import { newestOn, unlockedOn } from './unlocks';

const DAYS = { pan: 1, cafe: 1, mula: 3, trile: 7 };
const IDS = ['pan', 'cafe', 'mula', 'trile'] as const;

describe('desbloqueos de la semana', () => {
  it('cada día trae lo suyo y conserva lo anterior', () => {
    expect(unlockedOn(1, IDS, DAYS)).toEqual(['pan', 'cafe']);
    expect(unlockedOn(3, IDS, DAYS)).toEqual(['pan', 'cafe', 'mula']);
    expect(unlockedOn(7, IDS, DAYS)).toEqual([...IDS]);
  });

  it('lo más nuevo es lo del último desbloqueo, aunque no sea de hoy', () => {
    expect(newestOn(3, IDS, DAYS)).toEqual(['mula']);
    expect(newestOn(5, IDS, DAYS)).toEqual(['mula']);
    expect(newestOn(7, IDS, DAYS)).toEqual(['trile']);
  });

  it('sin nada desbloqueado, no hay nada nuevo', () => {
    expect(newestOn(1, ['mula'], DAYS)).toEqual([]);
  });

  it('todos los imprevistos y productos tienen su día, dentro de la semana', () => {
    expect(Object.keys(UNLOCK_DAY.incidents).sort()).toEqual([...INCIDENT_IDS].sort());
    expect(Object.keys(UNLOCK_DAY.products).sort()).toEqual([...PRODUCT_IDS].sort());
    for (const day of [
      ...Object.values(UNLOCK_DAY.incidents),
      ...Object.values(UNLOCK_DAY.products),
    ]) {
      expect(day).toBeGreaterThanOrEqual(1);
      expect(day).toBeLessThanOrEqual(STORY_DAYS);
    }
  });
});
