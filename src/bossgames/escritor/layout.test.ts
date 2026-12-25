import { describe, expect, it } from 'vitest';
import { MICROGAME_AREA } from '../../config';
import { isInside } from '../../ui/coords';
import { createStroke, ENDING, PAGE, TRAIL_END, wordBoxes } from './layout';

/** «Entonces cayó un piano», a unos 20 px por letra. */
const boxes = wordBoxes([163, 82, 41, 102], 20);
const [, cayo, un, piano] = boxes as [
  never,
  (typeof boxes)[0],
  (typeof boxes)[0],
  (typeof boxes)[0],
];
const middle = (box: (typeof boxes)[0]) => box.y + box.height / 2;
const swipe = (from: number, to: number, y = middle(piano), toY = y) => {
  const stroke = createStroke(boxes);
  return stroke.move({ x: from, y }, { x: to, y: toY });
};

describe('las palabras en la página', () => {
  it('caben, seguidas y centradas, con sitio de sobra para el dedo', () => {
    for (const box of boxes) {
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(isInside(box, PAGE)).toBe(true);
    }
    expect(boxes[0]!.x - PAGE.x).toBeCloseTo(PAGE.x + PAGE.width - (piano.x + piano.width));
    expect(isInside(ENDING.scrap, MICROGAME_AREA.boss.full)).toBe(true);
    expect(isInside(TRAIL_END, MICROGAME_AREA.boss.full)).toBe(true);
  });
});

describe('tachar', () => {
  it('vale cruzar la mayor parte de la palabra, en cualquier sentido', () => {
    expect(swipe(piano.x + 10, piano.x + piano.width - 10)).toEqual([3]);
    expect(swipe(piano.x + piano.width - 10, piano.x + 10)).toEqual([3]);
  });

  it('no vale quedarse corto ni pasar por fuera', () => {
    expect(swipe(piano.x, piano.x + piano.width * 0.4)).toEqual([]);
    expect(swipe(piano.x, piano.x + piano.width, piano.y - 10)).toEqual([]);
    // De arriba abajo no tacha nada.
    expect(swipe(piano.x + 50, piano.x + 52, piano.y - 30, piano.y + 90)).toEqual([]);
  });

  it('suma los pasos de un mismo trazo, y uno largo cruza varias', () => {
    const stroke = createStroke(boxes);
    const y = middle(piano);
    expect(stroke.move({ x: piano.x, y }, { x: piano.x + 40, y })).toEqual([]);
    expect(stroke.move({ x: piano.x + 40, y }, { x: piano.x + 80, y })).toEqual([3]);
    expect(swipe(cayo.x, piano.x + piano.width)).toEqual([1, 2, 3]);
    expect(swipe(un.x, piano.x + piano.width)).toEqual([2, 3]);
  });

  it('en diagonal suave también, pero solo lo que va dentro de la palabra', () => {
    const y = middle(piano);
    expect(swipe(piano.x, piano.x + piano.width, y - 20, y + 20)).toEqual([3]);
  });
});
