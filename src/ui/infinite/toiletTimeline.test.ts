import { describe, expect, it } from 'vitest';
import { MICROGAME_AREA } from '../../config';
import { BOWL, drained, FLUSH_MS, SPLASH_MS, splashScale, turdAt } from './toiletTimeline';

describe('el váter en pantalla', () => {
  it('el zurullo sale de donde estaba el cliente y acaba en la taza', () => {
    const from = { x: 160, y: 80 };
    expect(turdAt(from, 0)).toEqual(from);
    const end = turdAt(from, 1);
    expect(end.x).toBeCloseTo(BOWL.x);
    expect(end.y).toBeCloseTo(BOWL.y);
  });

  it('nunca pasa por encima del microjuego', () => {
    const { x, y, width } = MICROGAME_AREA.infinite.full;
    for (const start of [160, 420, 570, 720]) {
      for (let t = 0; t <= 1; t += 0.01) {
        const at = turdAt({ x: start, y: 80 }, t);
        expect(at.x > x + width || at.y < y, `desde ${start}, en ${t}`).toBe(true);
      }
    }
  });

  it('crece un momento al caer alguien y vuelve a su tamaño', () => {
    expect(splashScale(0)).toEqual({ x: 1, y: 1 });
    expect(splashScale(SPLASH_MS / 2).x).toBeCloseTo(1.4);
    expect(splashScale(SPLASH_MS)).toEqual({ x: 1, y: 1 });
  });

  it('se vacía poco a poco', () => {
    expect(drained(4, 0, 0)).toBe(4);
    expect(drained(4, 0, FLUSH_MS / 2)).toBe(2);
    expect(drained(4, 0, FLUSH_MS)).toBe(0);
  });
});
