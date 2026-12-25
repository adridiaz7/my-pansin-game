import { describe, expect, it } from 'vitest';
import { MICROGAME_AREA } from '../../src/config';
import { TABLE_BOX } from '../../src/ui/boss/bosses';
import { LIENZO, ZONA } from '../../tools/mesa/lienzo.mjs';
import { sinColumnas, trozos } from '../../tools/mesa/trozos.mjs';

const area = { x: 312, y: 136, width: 632, height: 388 };
const ficha = {
  caja: [100, 50, 1100, 750],
  liso: [140, 80, 1060, 700],
  escala: 0.25,
  corte: [100, 60, 200, 80],
} as const;

describe('el troceado de una mesa', () => {
  it('deja la parte lisa justo sobre la zona de juego, con el borde a su escala', () => {
    const { fuera } = trozos({ ...ficha, area });
    expect(fuera).toEqual({ x0: 302, y0: 128.5, x1: 954, y1: 536.5 });
  });

  it('no deforma las esquinas y reparte el resto sin huecos', () => {
    const { partes } = trozos({ ...ficha, area });
    expect(partes).toHaveLength(9);
    const [arribaIzquierda, arriba, arribaDerecha] = partes;
    expect(arribaIzquierda!.dst).toEqual({ x0: 302, y0: 128.5, x1: 327, y1: 143.5 });
    expect(arriba!.dst.x0).toBe(327);
    expect(arriba!.dst.x1).toBe(arribaDerecha!.dst.x0);
    expect(arribaDerecha!.src).toEqual({ left: 900, top: 50, width: 200, height: 60 });
  });

  it('repite un borde en vez de estirarlo, en trozos casi a su escala', () => {
    const { partes } = trozos({ ...ficha, area, repetir: ['arriba'] });
    // 577 px de juego de borde entre las esquinas; cada copia, a su escala, mide 175.
    const copias = partes.filter((p) => p.src.top === 50 && p.src.left === 200);
    expect(copias).toHaveLength(3);
    expect(copias[2]!.dst.x1).toBeCloseTo(904);
  });

  it('no admite un corte que parta el borde', () => {
    expect(() => trozos({ ...ficha, corte: [20, 60, 200, 80], area })).toThrow(/corte/);
  });
});

describe('quitar franjas verticales del original', () => {
  it('desplaza lo que queda a la derecha de cada franja', () => {
    const { tramos, x } = sinColumnas(1000, [
      [100, 160],
      [800, 850],
    ]);
    expect(tramos).toEqual([
      [0, 100],
      [160, 800],
      [850, 1000],
    ]);
    expect([x(50), x(200), x(900)]).toEqual([50, 140, 790]);
  });
});

describe('el lienzo de las mesas', () => {
  it('es el mismo que usa el juego', () => {
    expect(LIENZO).toEqual(TABLE_BOX);
    expect(ZONA).toEqual(MICROGAME_AREA.boss.full);
  });
});
