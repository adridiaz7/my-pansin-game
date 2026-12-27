import { describe, expect, it } from 'vitest';
import { GAME_HEIGHT, GAME_WIDTH } from '../../config';
import type { Rect } from '../coords';
import { MUTE_BUTTON } from '../sound/muteLayout';
import { BATHROOM, DOOR, SHOE } from '../story/anocheLayout';
import {
  CONFIRM_BUTTONS,
  PLANKS,
  SETTINGS_BUTTONS,
  SHOE_BUTTON,
  signItems,
  signRects,
} from './menuLayout';
import { plankPoint, titleDropFrame } from './titleDrop';

const overlap = (a: Rect, b: Rect) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const shoe: Rect = { x: SHOE.x - 36, y: SHOE.y - 36, width: 72, height: 45 };
/** El marco de la ventana del baño sobresale de su hueco. */
const bathroom: Rect = {
  x: BATHROOM.x - 9,
  y: BATHROOM.y - 9,
  width: BATHROOM.width + 18,
  height: BATHROOM.height + 18,
};
const signs = [signItems(false), signItems(true)].map((items) => signRects(items.length));
const buttons = [
  ...signs.flat(),
  ...Object.values(CONFIRM_BUTTONS),
  ...Object.values(SETTINGS_BUTTONS),
  SHOE_BUTTON,
];

describe('los carteles', () => {
  it('sin partida, Historia e Infinito; con ella, continuar manda', () => {
    expect(signItems(false)).toEqual(['story', 'infinite']);
    expect(signItems(true)).toEqual(['continue', 'newGame', 'infinite']);
    expect(signRects(3)[0]!.width).toBeGreaterThan(signRects(3)[1]!.width);
  });

  it('todo lo que se toca es de dedo, está en la zona segura y no tapa el silencio', () => {
    for (const rect of buttons) {
      expect(rect.width).toBeGreaterThanOrEqual(80);
      expect(rect.height).toBeGreaterThanOrEqual(80);
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.width).toBeLessThanOrEqual(GAME_WIDTH);
      expect(rect.y + rect.height).toBeLessThanOrEqual(GAME_HEIGHT);
      expect(overlap(rect, MUTE_BUTTON)).toBe(false);
    }
  });

  it('no se pisan entre sí ni tapan la ventana del baño, la puerta o el zapato', () => {
    for (const column of signs) {
      column.forEach((rect, i) => {
        for (const other of column.slice(i + 1)) expect(overlap(rect, other)).toBe(false);
        for (const keep of [bathroom, DOOR, shoe]) expect(overlap(rect, keep)).toBe(false);
      });
    }
  });

  it('«Sí, borrar» no cae donde estaba «Partida nueva»', () => {
    expect(overlap(CONFIRM_BUTTONS.erase, signRects(3)[1]!)).toBe(false);
  });

  it('los ajustes salen del zapato sin taparlo, y el zapato se toca donde está', () => {
    const { sound, replay, credits, back } = SETTINGS_BUTTONS;
    for (const [a, b] of [
      [sound, replay],
      [sound, back],
      [replay, back],
      [credits, sound],
      [credits, replay],
      [credits, back],
    ] as const) {
      expect(overlap(a, b)).toBe(false);
    }
    for (const rect of [sound, replay, credits, back])
      expect(overlap(rect, SHOE_BUTTON)).toBe(false);
    expect(shoe.x).toBeGreaterThanOrEqual(SHOE_BUTTON.x);
    expect(shoe.x + shoe.width).toBeLessThanOrEqual(SHOE_BUTTON.x + SHOE_BUTTON.width);
    for (const column of signs) {
      for (const rect of column) expect(overlap(rect, SHOE_BUTTON)).toBe(false);
    }
  });
});

describe('el título en reposo', () => {
  it('no tapa el baño, la puerta, el zapato ni los carteles', () => {
    for (let ms = 30_000; ms < 33_000; ms += 100) {
      const { planks } = titleDropFrame(ms, 3);
      for (const id of ['pansin', 'bakery', 'shitty'] as const) {
        const { width, height } = PLANKS[id];
        const corners = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([x, y]) => plankPoint(planks[id]!, { x: (x! * width) / 2, y: (y! * height) / 2 }));
        const xs = corners.map((c) => c.x);
        const ys = corners.map((c) => c.y);
        const box: Rect = {
          x: Math.min(...xs),
          y: Math.min(...ys),
          width: Math.max(...xs) - Math.min(...xs),
          height: Math.max(...ys) - Math.min(...ys),
        };
        expect(box.y).toBeGreaterThanOrEqual(0);
        for (const keep of [bathroom, DOOR, shoe, ...signs.flat()]) {
          expect(overlap(box, keep), `${id} a los ${ms}`).toBe(false);
        }
      }
    }
  });
});
