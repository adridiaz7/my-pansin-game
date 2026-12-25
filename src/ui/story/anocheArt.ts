/** Las estrellitas de «Anoche», dibujadas por código: lo demás son imágenes (ver `anocheLayout.ts`). */
import * as Phaser from 'phaser';
import { COLORS } from '../../config';

type Graphics = Phaser.GameObjects.Graphics;

/** Una estrella de cómic, amarilla con tinta. */
export function drawStar(g: Graphics, x: number, y: number, radius: number, turn: number): void {
  const points = (size: number) =>
    Array.from({ length: 10 }, (_, i) => {
      const angle = turn + (i / 10) * Math.PI * 2;
      const reach = i % 2 ? size * 0.45 : size;
      return new Phaser.Math.Vector2(x + Math.sin(angle) * reach, y - Math.cos(angle) * reach);
    });
  g.fillStyle(COLORS.ink).fillPoints(points(radius + 4), true);
  g.fillStyle(COLORS.timer).fillPoints(points(radius), true);
}
