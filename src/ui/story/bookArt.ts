/**
 * El libro que Pansin lee tras el mostrador, con sus manos encima, y las viñetas como páginas suyas.
 */
import * as Phaser from 'phaser';
import { COLORS, RENDER_SCALE } from '../../config';
import type { Rect } from '../coords';
import { ART } from './anocheLayout';

/** Abierto, visto por fuera. (x, y) de la capa es el centro de su borde de abajo. */
export const BOOK = { width: 216, height: 188 };
/** A la escala de Pansin tras el mostrador, que es más pequeño que de cerca. */
export const BOOK_SCALE = 0.74;

/** Lo que sobresalen las tapas de la página. */
const COVER = 16;
const LEATHER = 0x7a4a2a;
const LEATHER_DARK = 0x52301c;
const PAPER = 0xf7dcc0;
const PAPER_EDGE = 0xcdb18e;
/** Sus manos y los puños de la camisa. */
const SKIN = 0xd89668;
const SHIRT = 0xb27a2c;

type Graphics = Phaser.GameObjects.Graphics;

function shape(g: Graphics, color: number, points: [number, number][]): void {
  const path = points.map(([x, y]) => new Phaser.Math.Vector2(x, y));
  g.fillStyle(color).fillPoints(path, true);
  g.lineStyle(3, COLORS.ink).strokePoints(path, true, true);
}

/** El libro por fuera, sujeto por los lados. (x, y): el centro de su borde de abajo. */
export function createBook(
  scene: Phaser.Scene,
  x: number,
  y: number,
): Phaser.GameObjects.Container {
  // Los puños y las palmas, detrás de la tapa; por delante solo asoman los dedos.
  const palms = scene.add.graphics();
  const cover = scene.add
    .image(0, 0, ART.book)
    .setOrigin(0.5, 1)
    .setScale(1 / RENDER_SCALE);
  const fingers = scene.add.graphics();
  for (const side of [-1, 1]) drawHand(palms, fingers, side);
  return scene.add.container(x, y, [palms, cover, fingers]).setScale(BOOK_SCALE);
}

/** Una mano agarrando el canto: `side` es -1 a la izquierda y 1 a la derecha. */
function drawHand(palms: Graphics, fingers: Graphics, side: number): void {
  const edge = side * (BOOK.width / 2 - 8);
  const blob = (g: Graphics, color: number, x: number, y: number, w: number, h: number) => {
    g.fillStyle(COLORS.ink).fillEllipse(x, y, w + 5, h + 5);
    g.fillStyle(color).fillEllipse(x, y, w, h);
  };
  blob(palms, SHIRT, edge + side * 20, -48, 34, 40);
  blob(palms, SKIN, edge + side * 5, -68, 30, 50);
  [-86, -73, -60, -48].forEach((y, i) => {
    // El meñique, más corto.
    const length = i === 3 ? 20 : 27 - i;
    blob(fingers, SKIN, edge - side * (length / 2 - 7), y, length, 12);
  });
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
