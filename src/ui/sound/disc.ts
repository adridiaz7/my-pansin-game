import type * as Phaser from 'phaser';
import { COLORS } from '../../config';

/** Los botones de sonido y saltar: una sombra translúcida y el icono en crema, para que no compitan con el juego. */
export const ICON = { color: COLORS.bubble, alpha: 0.85 };

export function drawDisc(g: Phaser.GameObjects.Graphics, radius: number): void {
  g.fillStyle(COLORS.outline, 0.5).fillCircle(0, 0, radius);
  g.lineStyle(1.2, COLORS.bubble, 0.3).strokeCircle(0, 0, radius - 0.6);
}
