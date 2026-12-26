/**
 * Los dibujos de «Señales de humo»: el barco, los borrones, los aros y el chocolate son imágenes
 * (`tools/objetos/jefe_pirata_*`); el humo que se traza va por código, porque su forma cambia siempre.
 */
import * as Phaser from 'phaser';
import ringUrl from '../../../assets/sprites/jefe_pirata_aro.webp';
import shipUrl from '../../../assets/sprites/jefe_pirata_barco.webp';
import blotUrl from '../../../assets/sprites/jefe_pirata_borron.webp';
import chocolateUrl from '../../../assets/sprites/jefe_pirata_chocolate.webp';
import puffUrl from '../../../assets/sprites/jefe_pirata_voluta.webp';
import { COLORS, RENDER_SCALE } from '../../config';
import { createRng } from '../../core/rng';
import type { Point } from '../../ui/coords';
import { CHOCOLATE, JOINT } from './layout';
import { FINALE_SHAPE, placeShape } from './shapes';

export const SMOKE_WHITE = 0xece8df;
export const SMOKE_SHADE = 0xc3c0bb;
const PAPER = 0xf4ead8;
const SHIP_ART = 'pirata-barco';
const RING_ART = 'pirata-aro';
const BLOT_ART = 'pirata-borron';
const CHOCOLATE_ART = 'pirata-chocolate';
const PUFF_ART = 'pirata-voluta';
/** El radio de lo dibujado en cada archivo, en píxeles del archivo. */
const RING_RADIUS = 112;
const BLOT_RADIUS = 76;
/** La imagen va al tamaño de su salto más grande; en reposo, algo más pequeña. */
export const SHIP_POP = 1.12;

export function preloadArt(scene: Phaser.Scene): void {
  scene.load.image(SHIP_ART, shipUrl);
  scene.load.image(RING_ART, ringUrl);
  scene.load.image(BLOT_ART, blotUrl);
  scene.load.image(CHOCOLATE_ART, chocolateUrl);
  scene.load.image(PUFF_ART, puffUrl);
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

/** Un aro de humo, centrado en (0, 0). Va en un contenedor para que se le pueda dar tamaño aparte. */
export const addRing = (scene: Phaser.Scene, radius: number) =>
  scene.add.container(0, 0, [
    scene.add.image(0, 0, RING_ART).setScale((radius + 11) / RING_RADIUS),
  ]);

/** La voluta que queda de un aro reventado. */
export const addPuff = (scene: Phaser.Scene) =>
  scene.add.image(0, 0, PUFF_ART).setScale(1 / RENDER_SCALE);

export const addBlot = (scene: Phaser.Scene) => scene.add.image(0, 0, BLOT_ART);

/** Un borrón de hollín: se aclara según se limpia (`dirt`, de 1 a 0). */
export function poseBlot(
  image: Phaser.GameObjects.Image,
  { x, y, id, dirt }: Point & { id: number; dirt: number },
  radius: number,
): void {
  image
    .setVisible(true)
    .setPosition(x, y)
    .setScale((radius + 4) / BLOT_RADIUS)
    // Cada uno un poco torcido, para que no parezcan sellos.
    .setRotation(Math.sin(id * 2.4) * 0.3)
    .setAlpha(0.35 + 0.65 * dirt);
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

/** Una tableta de chocolate, centrada en su sitio; `ghost` es el hueco que la espera. */
export function addChocolate(scene: Phaser.Scene, ghost: boolean) {
  const image = scene.add.image(0, 0, CHOCOLATE_ART);
  image.setScale((CHOCOLATE.width + 6) / image.width);
  if (ghost) image.setTint(COLORS.ink).setTintMode(Phaser.TintModes.FILL).setAlpha(0.35);
  return scene.add.container(0, 0, [image]);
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
