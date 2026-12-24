import { describe, expect, it } from 'vitest';
import { isTestRun } from './testRun';

const run = (query: string, dev = true) => isTestRun(new URLSearchParams(query), dev);

describe('qué direcciones son de prueba', () => {
  it('las que cambian la partida', () => {
    for (const name of [
      'seed',
      'dia',
      'bote',
      'duracion',
      'objetivo',
      'dificultad',
      'velocidad',
      'imprevistos',
      'jefe',
      'punta',
      'apagon',
      'suceso',
      'microgame',
      'client',
      'relleno',
    ]) {
      expect(run(`${name}=1`), name).toBe(true);
    }
  });

  it('saltarse la historia o la presentación no cambia la partida', () => {
    expect(run('')).toBe(false);
    expect(run('historia=0&intro=0')).toBe(false);
  });

  it('en la versión final solo cuenta la semilla, que es lo único que se lee', () => {
    expect(run('seed=x', false)).toBe(true);
    expect(run('dia=3&bote=100', false)).toBe(false);
  });
});
