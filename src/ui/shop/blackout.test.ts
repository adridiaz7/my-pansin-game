import { describe, expect, it } from 'vitest';
import { BLACKOUT, MICROGAME_AREA } from '../../config';
import { blackoutLevel, createLights, lightSpot } from './blackout';

describe('el apagón en pantalla', () => {
  it('parpadea antes de quedarse a oscuras y vuelve poco a poco', () => {
    const start = [0, 200, 500, 700].map((ms) => blackoutLevel(true, ms));
    expect(start[1]).toBeLessThan(start[0]!);
    expect(start[2]).toBeGreaterThan(start[1]!);
    expect(start[3]).toBeLessThan(start[2]!);
    expect(blackoutLevel(true, 1_000)).toBe(1);
    expect(blackoutLevel(false, 0)).toBe(1);
    expect(blackoutLevel(false, BLACKOUT.returnMs)).toBe(0);
    expect(blackoutLevel(false, Infinity)).toBe(0);
  });

  it('la luz sigue al dedo, salvo en los microjuegos de machacar y en el tirachinas', () => {
    const lights = { ...createLights(), pointer: { x: 100, y: 200 } };
    const { full, withButton } = MICROGAME_AREA.normal;
    expect(lightSpot(lights)).toMatchObject({ x: 100, y: 200 });
    expect(lightSpot(lights, { id: 'cortar', usesActionButton: false, area: full })).toEqual({
      x: 100,
      y: 200,
      radius: BLACKOUT.radius,
    });
    expect(lightSpot(lights, { id: 'hornear', usesActionButton: false, area: full })).toEqual({
      x: 100,
      y: 200,
      radius: BLACKOUT.wideRadius,
    });
    // En el tirachinas el dedo tira hacia atrás y se llevaría la luz lejos de la boca de la mula.
    expect(lightSpot(lights, { id: 'alimentar', usesActionButton: false, area: full })).toEqual({
      x: full.x + full.width / 2,
      y: full.y + full.height / 2,
      radius: BLACKOUT.fixed.alimentar,
    });
    // En estos hay que ver a la vez sitios muy separados: la luz no se va con el dedo.
    for (const id of ['trile', 'proteger', 'esconder', 'esquivar']) {
      const spot = lightSpot(lights, { id, usesActionButton: false, area: full });
      expect(spot).toMatchObject({ x: full.x + full.width / 2, y: full.y + full.height / 2 });
      expect(spot.radius).toBeGreaterThan(BLACKOUT.wideRadius);
    }
    expect(lightSpot(lights, { id: 'amasar', usesActionButton: true, area: withButton })).toEqual({
      x: withButton.x + withButton.width / 2,
      y: withButton.y + withButton.height / 2,
      radius: BLACKOUT.wideRadius,
    });
  });
});
