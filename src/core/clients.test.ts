import { describe, expect, it } from 'vitest';
import { STORY_DAYS, UNLOCK_DAY } from '../config';
import { CLIENT_TYPE_IDS, CLIENT_TYPES, clientsOn, debutsOn } from './clients';

const days = Array.from({ length: STORY_DAYS }, (_, i) => i + 1);

describe('fichas de cliente', () => {
  it('la abuela tiene más paciencia que la monja, y la monja más que el luchador', () => {
    const { abuela, monja, luchador } = CLIENT_TYPES;
    expect(abuela.patienceMs).toBeGreaterThan(monja.patienceMs);
    expect(monja.patienceMs).toBeGreaterThan(luchador.patienceMs);
  });

  it('el caballero es de los de paciencia alta: nadie aguanta más que él', () => {
    for (const id of CLIENT_TYPE_IDS) {
      expect(CLIENT_TYPES.caballero.patienceMs).toBeGreaterThanOrEqual(CLIENT_TYPES[id].patienceMs);
    }
  });
});

describe('qué clientes salen cada día', () => {
  it('todos los del sorteo tienen su día dentro de la semana, y los enanos no entran', () => {
    expect(Object.keys(UNLOCK_DAY.clients).sort()).toEqual([...CLIENT_TYPE_IDS].sort());
    for (const day of Object.values(UNLOCK_DAY.clients)) {
      expect(days).toContain(day);
    }
    expect(clientsOn(STORY_DAYS)).not.toContain('enanos');
  });

  it('el primer día salen los de siempre y ninguno de la segunda ronda', () => {
    expect(clientsOn(1)).toEqual([
      'abuela',
      'monja',
      'luchador',
      'bailarina',
      'gallina',
      'hamster',
      'rana',
      'vater',
    ]);
  });

  it('cada día trae uno o dos nuevos y conserva los anteriores', () => {
    for (const day of days.slice(1)) {
      const before = clientsOn(day - 1);
      const today = clientsOn(day);
      expect(today).toEqual(expect.arrayContaining(before));
      expect(today.length - before.length).toBeGreaterThanOrEqual(1);
      expect(today.length - before.length).toBeLessThanOrEqual(2);
    }
  });

  it('el último día ya salen todos', () => {
    expect(clientsOn(STORY_DAYS)).toEqual([...CLIENT_TYPE_IDS]);
  });
});

describe('estrenos del día', () => {
  it('son los que se desbloquean justo ese día', () => {
    expect(debutsOn(4)).toEqual(['momia', 'mago']);
    expect(debutsOn(7)).toEqual(['centauro']);
  });

  it('el primer día no hay: allí todos son nuevos', () => {
    expect(debutsOn(1)).toEqual([]);
  });
});
