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

  it('la luz sigue al dedo, salvo en los microjuegos de machacar', () => {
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
    expect(lightSpot(lights, { id: 'amasar', usesActionButton: true, area: withButton })).toEqual({
      x: withButton.x + withButton.width / 2,
      y: withButton.y + withButton.height / 2,
      radius: BLACKOUT.wideRadius,
    });
  });
});
