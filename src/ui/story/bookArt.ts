/** El libro de Pansin: la hoja que pasa, y las viñetas como páginas suyas. */
import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import type { Rect } from '../coords';
import { BOOK } from './storyLayout';

/** Lo que sobresalen las tapas de la página. */
const COVER = 16;
const LEATHER = 0x7a4a2a;
const LEATHER_DARK = 0x52301c;
const PAPER = 0xf7dcc0;
const PAPER_EDGE = 0xcdb18e;
type Graphics = Phaser.GameObjects.Graphics;

function shape(g: Graphics, color: number, points: [number, number][]): void {
  const path = points.map(([x, y]) => new Phaser.Math.Vector2(x, y));
  g.fillStyle(color).fillPoints(path, true);
  g.lineStyle(3, COLORS.ink).strokePoints(path, true, true);
}

/** La hoja que se pasa, de un lado al otro, asomando por arriba del libro. `turn`: de 0 a 1. */
export function drawTurningPage(g: Graphics, turn: number): void {
  g.clear();
  if (turn <= 0 || turn >= 1) return;
  const reach = Math.cos(turn * Math.PI) * (BOOK.width / 2);
  const rise = Math.sin(turn * Math.PI) * 22;
  shape(g, PAPER, [
    [0, 0],
    [0, -6 - rise * 0.7],
    [reach, -20 - rise],
    [reach, -14],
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
