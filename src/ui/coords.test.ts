import { describe, expect, it } from 'vitest';
import { canvasView, clampToSafeZone, clientToGame, isInside } from './coords';

describe('coords', () => {
  const canvas = { left: 22, top: 15, width: 800, height: 360 };

  it('convierte de la pantalla a la zona segura descontando el margen lateral', () => {
    const view = { canvasWidth: 1200, canvasHeight: 540, margin: 120 };
    expect(clientToGame(22, 15, canvas, view)).toEqual({ x: -120, y: 0 });
    expect(clientToGame(422, 195, canvas, view)).toEqual({ x: 480, y: 270 });
  });

  it('mide en píxeles de juego un lienzo dibujado al doble', () => {
    expect(canvasView(1920, 1080)).toEqual({ canvasWidth: 960, canvasHeight: 540, margin: 0 });
    const wide = canvasView(2400, 1080);
    expect(wide).toEqual({ canvasWidth: 1200, canvasHeight: 540, margin: 120 });
    expect(clientToGame(422, 195, canvas, wide)).toEqual({ x: 480, y: 270 });
  });

  it('limita un punto a la zona segura', () => {
    expect(clampToSafeZone({ x: -50, y: 600 })).toEqual({ x: 0, y: 540 });
  });

  it('dice si un punto cae dentro de un rectángulo', () => {
    const rect = { x: 848, y: 428, width: 96, height: 96 };
    expect(isInside({ x: 848, y: 428 }, rect)).toBe(true);
    expect(isInside({ x: 945, y: 500 }, rect)).toBe(false);
  });
});
