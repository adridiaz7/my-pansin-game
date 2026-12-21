import { describe, expect, it } from 'vitest';
import { computeLayout } from './layout';

const at = (width: number, height: number, dpr = 1) => computeLayout({ width, height, dpr });

describe('computeLayout', () => {
  it('usa el factor entero cuando llena la pantalla', () => {
    expect(at(1920, 1080)).toMatchObject({ scale: 2, gameWidth: 960, left: 0, top: 0 });
    expect(at(3840, 2160).scale).toBe(4);
  });

  it('pasa a fraccionario si el entero llenaría menos del 90 %', () => {
    expect(at(1366, 768).scale).toBeCloseTo(768 / 540);
    expect(at(1920, 960).scale).toBeCloseTo(960 / 540);
  });

  it('calcula sobre píxeles físicos con devicePixelRatio 1,25 y 1,5', () => {
    expect(at(1536, 864, 1.25)).toMatchObject({ scale: 2, zoom: 1.6 });
    expect(at(1280, 720, 1.5)).toMatchObject({ scale: 2, gameWidth: 960 });
  });

  it('extiende el escenario por los lados hasta 1200 en móviles', () => {
    const layout = at(844, 390, 3);
    expect(layout).toMatchObject({ scale: 2, gameWidth: 1200 });
    expect(layout.left * 3).toBe(66);
    expect(layout.top * 3).toBe(45);
  });

  it('deja franjas laterales a partir de 1200', () => {
    const layout = at(2560, 1080);
    expect(layout.gameWidth).toBe(1200);
    expect(layout.left).toBe(80);
  });

  it('deja franjas arriba y abajo en pantallas 4:3', () => {
    const layout = at(1024, 768, 2);
    expect(layout).toMatchObject({ scale: 2, gameWidth: 1024 });
    expect(layout.top).toBe(114);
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
