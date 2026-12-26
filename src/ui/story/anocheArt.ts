/** Lo que «Anoche» y los finales dibujan por código: lo demás son imágenes (ver `anocheLayout.ts`). */
import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import type { Rect } from '../coords';
import { drawBox, inkText } from '../day/panelParts';
import { addText } from '../text';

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

/** Letra de cómic: amarilla con borde de tinta. */
export function comicText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  content: string,
  size: number,
): Phaser.GameObjects.Text {
  return addText(scene, x, y, content, {
    fontFamily: 'monospace',
    fontStyle: 'bold',
    fontSize: `${size}px`,
    color: '#e0c060',
    stroke: '#1e130f',
    strokeThickness: Math.round(size / 5),
    padding: { x: 14, y: 6 },
  }).setOrigin(0.5);
}

/** Un bocadillo (o cartel, sin rabito) que sale desde su centro. */
export function balloon(
  scene: Phaser.Scene,
  { x, y, width, height }: Rect,
  content: string,
  size: number,
  tail?: [number, number],
): Phaser.GameObjects.Container {
  const [cx, cy] = [x + width / 2, y + height / 2];
  const g = scene.add.graphics();
  const local = { x: -width / 2, y: -height / 2, width, height };
  if (tail) {
    const [tx, ty] = [tail[0] - cx, tail[1] - cy];
    const baseX = -width / 2 + 22;
    g.fillStyle(COLORS.ink).fillTriangle(baseX - 16, 0, baseX + 26, 4, tx - 3, ty + 3);
    drawBox(g, local, COLORS.bubble, 20);
    g.fillStyle(COLORS.bubble).fillTriangle(baseX - 8, 2, baseX + 18, 4, tx + 3, ty - 3);
  } else drawBox(g, local, COLORS.bubble, 10);
  return scene.add.container(cx, cy, [g, inkText(scene, 0, 0, content, size)]);
}

/** Enseña un bocadillo creciendo, de 0 a 1. */
export function pop(object: Phaser.GameObjects.Container, amount: number, tilt: number): void {
  object
    .setVisible(amount > 0)
    .setAlpha(amount)
    .setScale(0.6 + 0.4 * Phaser.Math.Easing.Back.Out(amount, 2))
    .setAngle(tilt);
}

export function drawHeart(g: Graphics, x: number, y: number, size: number, alpha: number): void {
  g.fillStyle(0xe2674f, alpha)
    .fillCircle(x - size * 0.5, y, size * 0.6)
    .fillCircle(x + size * 0.5, y, size * 0.6)
    .fillTriangle(
      x - size * 1.08,
      y + size * 0.2,
      x + size * 1.08,
      y + size * 0.2,
      x,
      y + size * 1.3,
    );
}
