import { describe, expect, it } from 'vitest';
import { computeLayout } from './layout';

const at = (width: number, height: number, dpr = 1) => computeLayout({ width, height, dpr });

describe('computeLayout', () => {
  it('llena la pantalla con cualquier factor, entero o no', () => {
    expect(at(1920, 1080)).toMatchObject({ scale: 2, gameWidth: 960, left: 0, top: 0 });
    expect(at(3840, 2160).scale).toBe(4);
    expect(at(1366, 768).scale).toBeCloseTo(768 / 540);
    // Antes se quedaba en ×2: ahora no desaprovecha ni un 5 %.
    expect(at(2048, 1152).scale).toBeCloseTo(1152 / 540);
    expect(at(800, 450).scale).toBeCloseTo(800 / 960);
  });

  it('calcula sobre píxeles físicos con devicePixelRatio 1,25 y 1,5', () => {
    expect(at(1536, 864, 1.25)).toMatchObject({ scale: 2, zoom: 1.6 });
    expect(at(1280, 720, 1.5)).toMatchObject({ scale: 2, gameWidth: 960 });
  });

  it('extiende el escenario por los lados, en un número par de píxeles de juego', () => {
    const layout = at(844, 390, 3);
    expect(layout.scale).toBeCloseTo(1170 / 540);
    expect(layout).toMatchObject({ gameWidth: 1168, left: 0, top: 0 });
  });

  it('deja franjas laterales a partir de 1200', () => {
    const layout = at(2560, 1080);
    expect(layout.gameWidth).toBe(1200);
    expect(layout.left).toBe(80);
  });

  it('deja franjas arriba y abajo en pantallas 4:3', () => {
    const layout = at(1024, 768, 2);
    expect(layout.scale).toBeCloseTo(2048 / 960);
    expect(layout).toMatchObject({ gameWidth: 960, left: 0, top: 96 });
  });

  it('coloca el lienzo siempre en un píxel físico entero', () => {
    const layout = at(915, 412, 2.625);
    expect(layout.left * 2.625).toBeCloseTo(Math.round(layout.left * 2.625));
    expect(layout.top * 2.625).toBeCloseTo(Math.round(layout.top * 2.625));
  });

  it('no falla con una ventana sin tamaño', () => {
    expect(at(0, 0).scale).toBeGreaterThan(0);
  });
});
