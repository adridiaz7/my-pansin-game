import { describe, expect, it } from 'vitest';
import { mustacheMask, shave } from './mustacheMask';

const [WIDTH, HEIGHT] = [40, 30];
const SKIN = [230, 170, 130, 255];
const INK = [20, 15, 10, 255];

/** Una cara: piel, el bigote de 20×8 y una línea fina de contorno que lo toca. */
function face() {
  const rgba = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const mustache = x >= 10 && x < 30 && y >= 8 && y < 16;
      const line = x === 10;
      rgba.set(mustache || line ? INK : SKIN, (y * WIDTH + x) * 4);
    }
  }
  return rgba;
}
const at = (x: number, y: number) => y * WIDTH + x;

describe('el bigote de Pansin', () => {
  it('coge la mancha gorda y deja las líneas finas', () => {
    const mask = mustacheMask(face(), WIDTH, HEIGHT, 2);
    expect(mask[at(20, 12)]).toBe(1);
    expect(mask[at(10, 1)]).toBe(0);
    expect(mask[at(10, 28)]).toBe(0);
    expect(mask[at(35, 12)]).toBe(0);
  });

  it('sin él queda piel, y lo demás no cambia', () => {
    const rgba = face();
    const mask = mustacheMask(rgba, WIDTH, HEIGHT, 2);
    shave(rgba, WIDTH, HEIGHT, mask);
    expect([...rgba.slice(at(20, 12) * 4, at(20, 12) * 4 + 4)]).toEqual(SKIN);
    expect([...rgba.slice(at(10, 1) * 4, at(10, 1) * 4 + 4)]).toEqual(INK);
  });
});
