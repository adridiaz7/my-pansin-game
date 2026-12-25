import { describe, expect, it } from 'vitest';
import { parseDayParams } from './dayParams';

const parse = (query: string) => parseDayParams(new URLSearchParams(query));

describe('parámetros de desarrollo del día', () => {
  it('sin parámetros no cambia nada', () => {
    expect(parse('')).toEqual({ values: {}, errors: [] });
  });

  it('duración en segundos, objetivo, dificultad, velocidad, día e intro', () => {
    expect(
      parse('duracion=60&objetivo=60&dificultad=2&velocidad=1.2&dia=3&intro=0').values,
    ).toEqual({ durationMs: 60_000, goal: 60, difficulty: 2, speed: 1.2, day: 3, intro: false });
  });

  it('un valor imposible se ignora y se avisa', () => {
    const result = parse('duracion=-1&dificultad=5&velocidad=abc&dia=9');
    expect(result.values).toEqual({});
    expect(result.errors).toHaveLength(4);
  });
});

describe('los imprevistos en desarrollo', () => {
  it('se pueden quitar o pedir uno en cada pedido', () => {
    expect(parse('imprevistos=0').values).toEqual({ incidents: 'none' });
    expect(parse('imprevistos=todos').values).toEqual({ incidents: 'all' });
    expect(parse('imprevistos=quizá').errors).toHaveLength(1);
  });
});

describe('el jefe en desarrollo', () => {
  it('se puede quitar o ir directo a él, con la tienda sin abrir', () => {
    expect(parse('jefe=0').values).toEqual({ boss: 'none' });
    expect(parse('jefe=ya').values).toEqual({ boss: 'now' });
    expect(parse('jefe=pedidos').values).toEqual({ boss: 'orders' });
    expect(parse('jefe=quizá').errors).toHaveLength(1);
  });

  it('se puede elegir cuál viene', () => {
    expect(parse('jefe=pirata').values).toEqual({ boss: 'now', bossId: 'pirata' });
  });
});

describe('la hora punta en desarrollo', () => {
  it('se puede quitar o tener desde el principio', () => {
    expect(parse('punta=0').values).toEqual({ rush: false });
    expect(parse('punta=ya').values).toEqual({ rush: 'now' });
    expect(parse('punta=quizá').errors).toHaveLength(1);
  });
});

describe('el apagón en desarrollo', () => {
  it('se puede quitar o tener todo el día', () => {
    expect(parse('apagon=0').values).toEqual({ blackouts: false });
    expect(parse('apagon=ya').values).toEqual({ blackouts: 'now' });
    expect(parse('apagon=quizá').errors).toHaveLength(1);
  });
});

describe('la historia en desarrollo', () => {
  it('`final` va directo a uno de los tres', () => {
    expect(parse('final=completo').values).toEqual({ ending: 'full' });
    expect(parse('final=parcial').values).toEqual({ ending: 'partial' });
    expect(parse('final=fallido').values).toEqual({ ending: 'failed' });
    expect(parse('final=otro').errors).toHaveLength(1);
  });

  it('`anoche=1` pide la escena de entrada sola', () => {
    expect(parse('anoche=1').values).toEqual({ anoche: true });
  });

  it('`historia=0` la quita', () => {
    expect(parse('historia=0').values).toEqual({ story: false });
  });
});

describe('los sucesos y el bote en desarrollo', () => {
  it('se puede traer uno cualquier día, y abrir con dinero', () => {
    expect(parse('suceso=pedo').values).toEqual({ event: 'quake' });
    expect(parse('suceso=papel').values).toEqual({ event: 'paper' });
    expect(parse('suceso=enanos').values).toEqual({ event: 'dwarfs' });
    expect(parse('bote=2000').values).toEqual({ pot: 2000 });
    expect(parse('suceso=otro&bote=-1').errors).toHaveLength(2);
  });
});
