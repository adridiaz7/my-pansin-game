import type * as Phaser from 'phaser';
import { COLORS } from '../../config';
import type { ProductId } from '../../core/recipes';
import { drawBubble } from '../bubble';
import type { Point, Rect } from '../coords';

/**
 * Los avisos que importan se reconocen por su forma y su color, sin leer el dibujo: verde, el bocata, en una nube de
 * gas; azul, el desatascador, en un estallido de cómic.
 */

const INK = 3.5;
const GAS = 0xb7dc4a;
const BURST = { edge: 0x2f93ea, face: 0xbfe6ff };

const middleOf = ({ x, y, width, height }: Rect): Point => ({
  x: x + width / 2,
  y: y + height / 2,
});

function drawTail(
  g: Phaser.GameObjects.Graphics,
  rect: Rect,
  tip: Point,
  color: number,
  extra: number,
): void {
  const { x, y } = middleOf(rect);
  const long = Math.hypot(tip.x - x, tip.y - y) || 1;
  const along = { x: (tip.x - x) / long, y: (tip.y - y) / long };
  const half = 9 + extra;
  g.fillStyle(color).fillTriangle(
    x - along.y * half,
    y + along.x * half,
    x + along.y * half,
    y - along.x * half,
    tip.x + along.x * extra * 1.6,
    tip.y + along.y * extra * 1.6,
  );
}

function drawGas(g: Phaser.GameObjects.Graphics, rect: Rect, tail: Point): void {
  const { x, y } = middleOf(rect);
  const puffs = Array.from({ length: 8 }, (_, i) => {
    const angle = (i * Math.PI) / 4 + 0.3;
    return {
      x: x + Math.cos(angle) * rect.width * 0.32,
      y: y + Math.sin(angle) * rect.height * 0.27,
      radius: Math.min(rect.width, rect.height) * (i % 2 ? 0.27 : 0.31),
    };
  });
  for (const [color, extra] of [
    [COLORS.ink, INK],
    [GAS, 0],
  ] as const) {
    drawTail(g, rect, tail, color, extra);
    g.fillStyle(color).fillEllipse(
      x,
      y,
      rect.width * 0.8 + extra * 2,
      rect.height * 0.7 + extra * 2,
    );
    for (const puff of puffs) g.fillCircle(puff.x, puff.y, puff.radius + extra);
  }
}

const SPIKES = 12;
/** Hasta dónde se hunde entre pincho y pincho, y cuánto sobresalen unos más que otros. */
const DIP = 0.76;
const LONGER = 0.07;

function spikes(rect: Rect, scale: number, extra = 0): Point[] {
  const { x, y } = middleOf(rect);
  return Array.from({ length: SPIKES * 2 }, (_, i) => {
    const angle = (i * Math.PI) / SPIKES + 0.1;
    const reach = i % 2 === 0 ? 1 + LONGER * ((i * 7) % 3) : DIP;
    return {
      x: x + Math.cos(angle) * ((rect.width / 2) * reach * scale + extra),
      y: y + Math.sin(angle) * ((rect.height / 2) * reach * scale + extra),
    };
  });
}

function drawBurst(g: Phaser.GameObjects.Graphics, rect: Rect, tail: Point): void {
  const fill = (points: Point[], color: number) =>
    g.fillStyle(color).fillPoints(points as Phaser.Math.Vector2[], true);
  drawTail(g, rect, tail, COLORS.ink, INK);
  // Los pinchos son finos: la tinta pesa algo más que en los demás para que no se pierda.
  fill(spikes(rect, 1, INK * 1.5), COLORS.ink);
  drawTail(g, rect, tail, BURST.edge, 0);
  fill(spikes(rect, 1), BURST.edge);
  fill(spikes(rect, 0.8), BURST.face);
}

/** El bocadillo que le toca a cada pedido. */
export function drawOrderBubble(
  g: Phaser.GameObjects.Graphics,
  rect: Rect,
  tail: Point,
  product: ProductId,
): void {
  if (product === 'bocata') drawGas(g, rect, tail);
  else if (product === 'disparos') drawBurst(g, rect, tail);
  else drawBubble(g, rect, { tail });
}
