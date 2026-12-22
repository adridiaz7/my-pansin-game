import { describe, expect, it } from 'vitest';
import { browPixels, mouthPixels, type ColorPixel } from './geometry';

const rows = (pixels: ColorPixel[], x: number) => pixels.filter((p) => p.x === x).map((p) => p.y);
const range = (values: number[]) => [Math.min(...values), Math.max(...values)];

describe('cejas', () => {
  const left = { outerX: 10, innerX: 20, y: 30 };
  const right = { outerX: 40, innerX: 30, y: 30 };

  it('el extremo junto a la nariz queda abajo y el de la sien sube', () => {
    for (const line of [left, right]) {
      const pixels = browPixels(line, 'frown');
      expect(Math.max(...rows(pixels, line.innerX))).toBe(line.y);
      expect(Math.max(...rows(pixels, line.outerX))).toBeLessThan(line.y);
    }
  });

  it('enfadado son más gruesas y más inclinadas', () => {
    const frown = browPixels(left, 'frown');
    const furious = browPixels(left, 'furious');
    expect(rows(furious, 15).length).toBeGreaterThan(rows(frown, 15).length);
    expect(Math.max(...rows(furious, 10))).toBeLessThan(Math.max(...rows(frown, 10)));
  });
});

describe('boca', () => {
  const mouth = { x: 50, y: 60, halfWidth: 8 };

  it('triste: las comisuras caen por debajo del centro', () => {
    const pixels = mouthPixels(mouth, 'sad');
    const [from, to] = range(pixels.map((p) => p.x));
    expect(Math.min(...rows(pixels, from!))).toBeGreaterThan(Math.min(...rows(pixels, mouth.x)));
    expect(Math.min(...rows(pixels, to!))).toBeGreaterThan(Math.min(...rows(pixels, mouth.x)));
  });

  it('gritando: es simétrica, con dientes y lengua, y se abre más en el segundo fotograma', () => {
    const shout = mouthPixels(mouth, 'shout');
    const [from, to] = range(shout.map((p) => p.x));
    expect(mouth.x - from!).toBe(mouth.halfWidth);
    expect(to! - mouth.x).toBe(mouth.halfWidth);
    expect(new Set(shout.map((p) => p.color)).size).toBe(3);
    const wide = mouthPixels(mouth, 'shoutWide');
    expect(range(wide.map((p) => p.y))[1]).toBeGreaterThan(range(shout.map((p) => p.y))[1]!);
  });
});
