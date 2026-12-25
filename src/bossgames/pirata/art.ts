/**
 * Los dibujos de «Señales de humo»: el barco es una imagen (`tools/objetos/jefe_pirata_barco`); el humo,
 * los borrones y el pedido van por código.
 */
import * as Phaser from 'phaser';
import shipUrl from '../../../assets/sprites/jefe_pirata_barco.webp';
import { COLORS, RENDER_SCALE } from '../../config';
import { createRng } from '../../core/rng';
import type { Point } from '../../ui/coords';
import { CHOCOLATE, JOINT } from './layout';
import { FINALE_SHAPE, placeShape } from './shapes';

export const SMOKE_WHITE = 0xece8df;
export const SMOKE_SHADE = 0xc3c0bb;
const SOOT = 0x2c2422;
const PAPER = 0xf4ead8;
const CHOCO = { fill: 0x6b3a22, shine: 0x8a5232 };
const SHIP_ART = 'pirata-barco';
/** La imagen va al tamaño de su salto más grande; en reposo, algo más pequeña. */
export const SHIP_POP = 1.12;

export function preloadShip(scene: Phaser.Scene): void {
  scene.load.image(SHIP_ART, shipUrl);
}

/**
 * Humo con cuerpo propio: primero todas las tintas y luego todos los rellenos, para que las bolas juntas
 * se lean como una sola nube, sobre fondo oscuro o claro.
 */
export function drawPuffs(
  g: Phaser.GameObjects.Graphics,
  points: readonly Point[],
  radius: number,
  wobbleMs = 0,
  alpha = 1,
): void {
  const size = (i: number) => radius * (1 + 0.14 * Math.sin(wobbleMs / 210 + i * 1.7));
  g.fillStyle(COLORS.ink, alpha);
  points.forEach(({ x, y }, i) => g.fillCircle(x, y, size(i) + 3.5));
  g.fillStyle(SMOKE_SHADE, alpha);
  points.forEach(({ x, y }, i) => g.fillCircle(x, y, size(i)));
  g.fillStyle(SMOKE_WHITE, alpha);
  points.forEach(({ x, y }, i) => g.fillCircle(x - 2, y - 2, size(i) * 0.72));
}

/** Un aro de humo, centrado en (0, 0). */
export function drawRing(g: Phaser.GameObjects.Graphics, radius: number): void {
  g.lineStyle(22, COLORS.ink).strokeCircle(0, 0, radius);
  g.lineStyle(14, SMOKE_SHADE).strokeCircle(0, 0, radius);
  g.lineStyle(8, SMOKE_WHITE).strokeCircle(-1, -2, radius);
}

/** Un borrón de hollín, con el borde claro para que se vea también sobre oscuro. */
export function drawBlot(
  g: Phaser.GameObjects.Graphics,
  at: Point,
  radius: number,
  id: number,
  dirt: number,
) {
  const rng = createRng(`borron-${id}`);
  const lumps = Array.from({ length: 9 }, (_, i) => {
    const angle = (i / 9) * Math.PI * 2;
    const out = radius * (0.62 + rng.next() * 0.2);
    return {
      x: at.x + Math.cos(angle) * out,
      y: at.y + Math.sin(angle) * out,
      r: radius * (0.3 + rng.next() * 0.2),
    };
  });
  const alpha = 0.35 + 0.65 * dirt;
  g.fillStyle(PAPER, alpha);
  for (const { x, y, r } of lumps) g.fillCircle(x, y, r + 4);
  g.fillStyle(SOOT, alpha);
  for (const { x, y, r } of lumps) g.fillCircle(x, y, r);
  g.fillCircle(at.x, at.y, radius * 0.78);
  // Cara de mala idea.
  g.fillStyle(PAPER, alpha);
  g.fillCircle(at.x - 9, at.y - 5, 5).fillCircle(at.x + 9, at.y - 5, 5);
  g.fillStyle(SOOT, alpha);
  g.fillCircle(at.x - 8, at.y - 4, 2.5).fillCircle(at.x + 8, at.y - 4, 2.5);
}

/** El barco lejano, pequeñito entre la niebla. */
export function addShip(scene: Phaser.Scene): Phaser.GameObjects.Container {
  const mist = scene.add.graphics().fillStyle(SMOKE_SHADE, 0.55).fillEllipse(0, 20, 132, 22);
  const hull = scene.add
    .image(0, 28, SHIP_ART)
    .setOrigin(0.5, 1)
    .setScale(1 / RENDER_SCALE / SHIP_POP);
  const foam = scene.add
    .graphics()
    .fillStyle(SMOKE_WHITE, 0.6)
    .fillEllipse(-28, 25, 52, 11)
    .fillEllipse(30, 27, 48, 10);
  return scene.add.container(0, 0, [mist, hull, foam]);
}

/** Un tramo del canuto, centrado en su sitio. `index` 0 es el filtro y 3 la punta, con su brasa. */
export function drawJoint(g: Phaser.GameObjects.Graphics, index: number, ghost = false): void {
  const half = JOINT.segment / 2;
  const wide = (i: number) => 9 + i * 4;
  const [bottom, top] = [wide(index), wide(index + 1)];
  const shape = [
    [-bottom, half],
    [-top, -half],
    [top, -half],
    [bottom, half],
  ].map(([x, y]) => new Phaser.Math.Vector2(x, y));
  if (ghost) {
    g.fillStyle(COLORS.ink, 0.28).fillPoints(shape, true);
    g.lineStyle(2, COLORS.flour, 0.8).strokePoints(shape, true, true);
    return;
  }
  g.fillStyle(index === 0 ? 0xd39a5a : PAPER).fillPoints(shape, true);
  g.lineStyle(4, COLORS.ink).strokePoints(shape, true, true);
  g.lineStyle(2, 0xc9b896);
  g.lineBetween(-bottom * 0.5, half - 6, top * 0.4, -half + 8);
  if (index === 3) {
    g.fillStyle(COLORS.ink).fillEllipse(0, -half, top * 2 + 6, 18);
    g.fillStyle(0xb04a34).fillEllipse(0, -half, top * 2, 12);
    g.fillStyle(0xe0c060).fillEllipse(-4, -half - 1, top, 5);
  }
}

/** Una tableta de chocolate, centrada en su sitio. */
export function drawChocolate(g: Phaser.GameObjects.Graphics, ghost = false): void {
  const { width, height } = CHOCOLATE;
  const [x, y] = [-width / 2, -height / 2 + 2];
  if (ghost) {
    g.fillStyle(COLORS.ink, 0.28).fillRoundedRect(x, y, width, height - 4, 5);
    g.lineStyle(2, COLORS.flour, 0.8).strokeRoundedRect(x, y, width, height - 4, 5);
    return;
  }
  g.fillStyle(COLORS.ink).fillRoundedRect(x - 3, y - 3, width + 6, height + 2, 7);
  g.fillStyle(CHOCO.fill).fillRoundedRect(x, y, width, height - 4, 5);
  g.fillStyle(CHOCO.shine);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) g.fillRoundedRect(x + 4 + i * 18, y + 4 + j * 19, 15, 15, 3);
}

/** La peineta en pequeño, para anunciar el final. */
export function drawHand(g: Phaser.GameObjects.Graphics, scale: number): void {
  const { dots } = placeShape(FINALE_SHAPE, createRng('mano'));
  const xs = dots.map(({ x }) => x);
  const ys = dots.map(({ y }) => y);
  const middle = (values: number[]) => (Math.min(...values) + Math.max(...values)) / 2;
  const [cx, cy] = [middle(xs), middle(ys)];
  const points = dots.map(
    ({ x, y }) => new Phaser.Math.Vector2((x - cx) * scale, (y - cy) * scale),
  );
  g.fillStyle(SMOKE_WHITE).fillPoints(points, true);
  g.lineStyle(5, COLORS.ink).strokePoints(points, true, true);
}
