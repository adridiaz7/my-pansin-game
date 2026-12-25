/**
 * El libro que Pansín lee en el baño y las viñetas como páginas suyas, dibujados por código. Para
 * cambiarlos por imágenes basta con cambiar lo que pintan estas dos funciones.
 */
import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import type { Rect } from '../coords';

/** Abierto, visto por fuera. (x, y) de la capa es el centro de su borde de abajo. */
export const BOOK = { width: 228, height: 128 };

/** Lo que sobresalen las tapas de la página. */
const COVER = 16;
const LEATHER = 0x7a4a2a;
const LEATHER_LIGHT = 0x96613a;
const LEATHER_DARK = 0x52301c;
const PAPER = 0xf7dcc0;
const PAPER_EDGE = 0xcdb18e;

type Graphics = Phaser.GameObjects.Graphics;

function shape(g: Graphics, color: number, points: [number, number][]): void {
  const path = points.map(([x, y]) => new Phaser.Math.Vector2(x, y));
  g.fillStyle(color).fillPoints(path, true);
  g.lineStyle(3, COLORS.ink).strokePoints(path, true, true);
}

/** El libro por fuera: dos tapas en uve, el lomo en medio y el canto de las hojas asomando. */
export function createBook(scene: Phaser.Scene, x: number, y: number): Graphics {
  const g = scene.add.graphics().setPosition(x, y);
  const half = BOOK.width / 2;
  const top = -BOOK.height;
  for (const side of [-1, 1]) {
    // Las hojas, por detrás de la tapa.
    shape(g, PAPER_EDGE, [
      [0, top + 12],
      [side * (half - 8), top - 10],
      [side * (half - 8), -16],
      [0, -2],
    ]);
    shape(g, side < 0 ? LEATHER : LEATHER_LIGHT, [
      [0, top + 18],
      [side * half, top],
      [side * half, -14],
      [0, 0],
    ]);
    // El filete de la tapa y las esquinas gastadas.
    g.lineStyle(2, LEATHER_DARK).strokePoints(
      [
        new Phaser.Math.Vector2(side * 16, top + 27),
        new Phaser.Math.Vector2(side * (half - 12), top + 12),
        new Phaser.Math.Vector2(side * (half - 12), -25),
        new Phaser.Math.Vector2(side * 16, -13),
      ],
      true,
      true,
    );
    shape(g, LEATHER_DARK, [
      [side * half, top],
      [side * (half - 22), top + 2],
      [side * half, top + 24],
    ]);
    shape(g, LEATHER_DARK, [
      [side * half, -14],
      [side * (half - 22), -12],
      [side * half, -38],
    ]);
    for (const [dx, dy] of [
      [46, 52],
      [78, 86],
      [30, 100],
    ] as const) {
      g.fillStyle(PAPER, 0.14).fillEllipse(side * dx, top + dy, 22, 6);
    }
  }
  shape(g, LEATHER_DARK, [
    [-10, top + 17],
    [10, top + 17],
    [10, 0],
    [-10, 0],
  ]);
  g.lineStyle(3, PAPER_EDGE, 0.5);
  for (const rib of [top + 34, -20]) g.lineBetween(-10, rib, 10, rib);
  return g;
}

/**
 * La hoja que se pasa, de un lado al otro. Va detrás del libro, así que solo asoma lo que sobresale por
 * arriba. `turn`: de 0 a 1.
 */
export function drawTurningPage(g: Graphics, turn: number): void {
  g.clear();
  if (turn <= 0 || turn >= 1) return;
  const reach = Math.cos(turn * Math.PI) * (BOOK.width / 2 + 6);
  const rise = Math.sin(turn * Math.PI) * 40;
  const top = -BOOK.height;
  shape(g, PAPER, [
    [0, top + 40],
    [0, top - 4 - rise * 0.7],
    [reach, top - 24 - rise],
    [reach, top + 30],
  ]);
}

/**
 * Una viñeta como página de ese libro: las tapas alrededor, el canto de las hojas y la sombra del lomo.
 * Centrada en `rect`, para poder encogerla hasta el libro.
 */
export function createPage(
  scene: Phaser.Scene,
  texture: string,
  { x, y, width, height }: Rect,
): Phaser.GameObjects.Container {
  const [w, h] = [width / 2, height / 2];
  const back = scene.add.graphics();
  back
    .fillStyle(COLORS.ink)
    .fillRoundedRect(-w - COVER - 4, -h - COVER, (w + COVER) * 2 + 8, (h + COVER) * 2, 12);
  back
    .fillStyle(LEATHER)
    .fillRoundedRect(-w - COVER, -h - COVER + 4, (w + COVER) * 2, (h + COVER) * 2 - 8, 9);
  back.fillStyle(PAPER_EDGE).fillRect(-w - 5, -h - 5, width + 14, height + 12);
  back.lineStyle(1.5, LEATHER_DARK, 0.6);
  for (const step of [8, 11]) {
    back.lineBetween(-w, h + step, w + step, h + step);
    back.lineBetween(w + step, -h, w + step, h + step);
  }
  back.fillStyle(PAPER).fillRect(-w - 5, -h - 5, width + 10, height + 10);
  const image = scene.add.image(0, 0, texture).setDisplaySize(width, height);
  // La curva de la hoja junto al lomo, muy suave: no se puede perder nada del dibujo.
  const spine = scene.add.graphics();
  spine.fillGradientStyle(COLORS.ink, COLORS.ink, COLORS.ink, COLORS.ink, 0.45, 0, 0.45, 0);
  spine.fillRect(-w - 5, -h - 5, 30, height + 10);
  spine
    .fillStyle(LEATHER_DARK)
    .fillRect(-w - COVER, -h - COVER + 4, COVER - 6, (h + COVER) * 2 - 8);
  spine.lineStyle(2, PAPER_EDGE, 0.7);
  for (const rib of [-h + 30, 0, h - 30]) spine.lineBetween(-w - COVER, rib, -w - 6, rib);
  return scene.add.container(x + w, y + h, [back, image, spine]);
}
