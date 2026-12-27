import type * as Phaser from 'phaser';
import { COLORS } from '../config';
import { bubbleDots, bubbleOutline, burstOutline, tailOutline } from './bubbleShape';
import type { Point, Rect } from './coords';

const INK = 3.5;
/** La tinta pesa más abajo a la derecha, como si la luz viniera de arriba a la izquierda. */
const WEIGHT = { x: 2, y: 3 };
const DOTS = 0xe0b48a;

interface BubbleOptions {
  /** Dónde está la boca de quien habla. */
  tail?: Point;
  /** Con pinchos. */
  shout?: boolean;
}

/** Un bocadillo de los que se hablan. Lo que se toca sigue siendo una caja (`drawBox`). */
export function drawBubble(
  g: Phaser.GameObjects.Graphics,
  rect: Rect,
  { tail, shout = false }: BubbleOptions = {},
): void {
  const outline = shout ? burstOutline : bubbleOutline;
  const fill = (points: Point[]) => g.fillPoints(points as Phaser.Math.Vector2[], true);
  g.fillStyle(COLORS.ink);
  if (tail) fill(tailOutline(rect, tail, INK));
  fill(outline(rect, INK));
  if (!shout) {
    fill(outline({ ...rect, x: rect.x + WEIGHT.x, y: rect.y + WEIGHT.y }, INK));
  }
  g.fillStyle(shout ? COLORS.flour : COLORS.bubble);
  fill(outline(rect));
  if (!shout) {
    g.fillStyle(DOTS);
    for (const { x, y, radius } of bubbleDots(rect)) g.fillCircle(x, y, radius);
    g.fillStyle(COLORS.bubble);
  }
  if (tail) fill(tailOutline(rect, tail));
}
