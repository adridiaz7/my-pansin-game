/** Lo que «Anoche» y los finales dibujan por código: lo demás son imágenes (ver `anocheLayout.ts`). */
import { drawBubble } from '../bubble';
import { isShout } from '../bubbleShape';
import * as Phaser from 'phaser';
import { COLORS, GAME_HEIGHT } from '../../config';
import type { Rect } from '../coords';
import { drawBox, lineText } from '../day/panelParts';
import { addText } from '../text';
import { DOOR } from './anocheLayout';
import { SHOUT } from '../fonts';

type Graphics = Phaser.GameObjects.Graphics;

/** La luz de dentro de casa. */
export const LIT = 0xf2c75c;

/** La puerta abierta: el hueco con luz y su reflejo en el suelo. */
export function drawDoor(g: Graphics, light: number): void {
  if (light <= 0) return;
  const { x, y, width, height } = DOOR;
  // Con arco, como la puerta pintada.
  const arch = (radius: number) => ({ tl: radius, tr: radius, bl: 0, br: 0 });
  g.fillStyle(COLORS.ink, light).fillRoundedRect(x, y, width, height, arch(50));
  g.fillStyle(LIT, light).fillRoundedRect(x + 5, y + 5, width - 10, height - 5, arch(46));
  g.fillStyle(LIT, 0.22 * light).fillPoints(
    [
      new Phaser.Math.Vector2(x, y + height),
      new Phaser.Math.Vector2(x + width, y + height),
      new Phaser.Math.Vector2(x + width + 46, GAME_HEIGHT),
      new Phaser.Math.Vector2(x - 46, GAME_HEIGHT),
    ],
    true,
  );
}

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
    ...SHOUT,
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
    drawBubble(g, local, {
      tail: { x: tail[0] - cx, y: tail[1] - cy },
      shout: isShout(content),
    });
  } else drawBox(g, local, COLORS.bubble, 10);
  return scene.add.container(cx, cy, [g, lineText(scene, 0, 0, content, size)]);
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
