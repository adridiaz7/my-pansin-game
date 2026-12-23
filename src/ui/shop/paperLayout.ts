import { GAME_WIDTH } from '../../config';
import type { Rect } from '../coords';

/** Dónde están los rollos sobre el mostrador, sin Phaser: así los tests saben dónde tocar. */
export const ROLL = { scale: 2.2, y: 340, gap: 190 };
export const rollX = (index: number, total: number) =>
  GAME_WIDTH / 2 + (index - (total - 1) / 2) * ROLL.gap;

/** Zona de toque de cada rollo; más grande que el dibujo, para el dedo. */
export const paperRect = (index: number, total: number): Rect => ({
  x: rollX(index, total) - 80,
  y: ROLL.y - 85,
  width: 160,
  height: 170,
});
