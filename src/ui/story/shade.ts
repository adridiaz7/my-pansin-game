import type * as Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH } from '../../config';
import type { Rect } from '../coords';

/** Oscurece la pantalla salvo un hueco: lo que se está explicando. */
export function drawShade(
  scene: Phaser.Scene,
  { x, y, width, height }: Rect,
): Phaser.GameObjects.Graphics {
  const left = -(MAX_GAME_WIDTH - GAME_WIDTH) / 2;
  const right = left + MAX_GAME_WIDTH;
  const shade = scene.add.graphics().fillStyle(COLORS.outline, 0.68);
  shade.fillRect(left, 0, MAX_GAME_WIDTH, y);
  shade.fillRect(left, y, x - left, height);
  shade.fillRect(x + width, y, right - x - width, height);
  shade.fillRect(left, y + height, MAX_GAME_WIDTH, GAME_HEIGHT - y - height);
  return shade;
}
