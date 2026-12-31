import { describe, expect, it } from 'vitest';
import { FART_MS, fartFrame } from './fart';

describe('el pedo dimensional', () => {
  it('avisa, tapa la pantalla entera y después se despeja', () => {
    expect(fartFrame(0)).toMatchObject({ cover: 0, shake: 0 });
    expect(fartFrame(FART_MS.rumble / 2).shake).toBeGreaterThan(0);
    expect(fartFrame(FART_MS.rumble + FART_MS.grow).cover).toBeCloseTo(1);
    expect(fartFrame(FART_MS.rumble + FART_MS.grow + FART_MS.clear)).toMatchObject({
      cover: 0,
      ended: true,
    });
  });

  it('se llega a la otra dimensión justo cuando no se ve nada', () => {
    const covered = FART_MS.rumble + FART_MS.grow;
    expect(fartFrame(covered - 1).arrived).toBe(false);
    expect(fartFrame(covered).arrived).toBe(true);
  });
});
