import * as Phaser from 'phaser';
import type { Mouth } from '../../audio/talk';
import { COLORS, RENDER_SCALE } from '../../config';
import { es } from '../../i18n/es';
import { money } from '../../i18n/money';
import { drawBubble } from '../bubble';
import type { Point, Rect } from '../coords';
import { moveMustache } from '../story/mustache';
import { drawBox, fit, inkText, signText } from './panelParts';

/** Piezas que comparten la presentación del día y su resumen. */

const PAPER = 0xfffaf0;
const PAPER_SHADE = 0xe2d5bb;
const TRACK = 0xd9c4a0;

/** Pansin asomado, y lo que dice en su bocadillo. */
export function drawPansin(
  scene: Phaser.Scene,
  { x, y }: Point,
  texture: string,
  mouth: () => Mouth | null,
): Phaser.GameObjects.Image {
  const pansin = scene.add
    .image(x, y, texture)
    .setOrigin(0.5, 1)
    .setScale(1 / RENDER_SCALE);
  moveMustache(scene, pansin, mouth);
  return pansin;
}

export function drawSpeech(
  scene: Phaser.Scene,
  rect: Rect,
  tail: Point,
  text: string,
  size: number,
): Phaser.GameObjects.GameObject[] {
  const back = scene.add.graphics();
  drawBubble(back, rect, { tail });
  const { x, y, width, height } = rect;
  return [back, inkText(scene, x + width / 2, y + height / 2 - 3, text, size, width - 40)];
}

/** Una ficha con un número grande y, debajo, qué es. */
export function drawFact(
  scene: Phaser.Scene,
  { x, y, width, height }: Rect,
  value: string,
  label: string,
  coin: boolean,
): Phaser.GameObjects.GameObject[] {
  const back = scene.add.graphics();
  drawBox(back, { x, y, width, height }, COLORS.bubble, 18);
  const middle = x + width / 2;
  const number = signText(scene, middle + (coin ? 14 : 0), y + height * 0.38, value, 36);
  fit(number, width - 28);
  if (coin) drawCoin(back, number.x - number.width / 2 - 17, number.y, 12);
  return [back, number, inkText(scene, middle, y + height * 0.76, label, 16)];
}

/** El rescate, a lo ancho: cuánto hay, cuánto piden y una barra. */
export function drawRansom(
  scene: Phaser.Scene,
  rect: Rect,
  pot: number,
  price: number,
): Phaser.GameObjects.GameObject[] {
  const back = scene.add.graphics();
  drawBox(back, rect, COLORS.bubble, 18);
  const { x, y, width, height } = rect;
  drawBar(back, { x: x + 18, y: y + height - 25, width: width - 36, height: 15 }, pot / price);
  const line = y + 21;
  return [
    back,
    inkText(scene, x + 18, line, es.day.ransomLabel, 17).setOrigin(0, 0.5),
    signText(scene, x + width - 18, line, `${money(pot)} / ${money(price)}`, 23).setOrigin(1, 0.5),
  ];
}

export function drawCoin(g: Phaser.GameObjects.Graphics, x: number, y: number, radius: number) {
  g.fillStyle(COLORS.ink).fillCircle(x, y, radius);
  g.fillStyle(COLORS.coin).fillCircle(x, y, radius - 3);
}

/** Lo que falta para el rescate, de un vistazo. */
export function drawBar(
  g: Phaser.GameObjects.Graphics,
  { x, y, width, height }: Rect,
  ratio: number,
  color: number = COLORS.good,
): void {
  g.fillStyle(COLORS.ink).fillRoundedRect(x, y, width, height, height / 2);
  g.fillStyle(TRACK).fillRoundedRect(x + 3, y + 3, width - 6, height - 6, (height - 6) / 2);
  const filled = Math.max(0, Math.min(1, ratio)) * (width - 6);
  // Más corto que alto no se puede redondear: se quedaría en una lenteja.
  if (filled < 3) return;
  const radius = Math.min((height - 6) / 2, filled / 2);
  g.fillStyle(color).fillRoundedRect(x + 3, y + 3, filled, height - 6, radius);
}

/** Una tira de papel higiénico que cuelga de su rollo, cortada por los agujeritos. */
export function drawToiletPaper(g: Phaser.GameObjects.Graphics, sheet: Rect): void {
  const { x, y, width, height } = sheet;
  const bottom = y + height;
  g.fillStyle(COLORS.ink).fillRect(x - 3, y, width + 6, height + 3);
  g.fillStyle(PAPER).fillRect(x, y, width, height);
  // El corte de abajo, a dientes.
  const teeth = Math.round(width / 16);
  const step = width / teeth;
  for (let i = 0; i < teeth; i++) {
    const left = x + i * step;
    g.fillStyle(COLORS.ink).fillTriangle(
      left,
      bottom,
      left + step,
      bottom,
      left + step / 2,
      bottom + 11,
    );
    g.fillStyle(PAPER).fillTriangle(
      left + 2,
      bottom - 1,
      left + step - 2,
      bottom - 1,
      left + step / 2,
      bottom + 6,
    );
  }
  g.fillStyle(PAPER_SHADE, 0.7).fillRect(x, y, width, 34);
  // El rollo, tumbado.
  const roll = { x: x - 22, y: y - 44, width: width + 44, height: 60 };
  g.fillStyle(COLORS.ink).fillRoundedRect(roll.x, roll.y, roll.width, roll.height, 30);
  g.fillStyle(PAPER_SHADE).fillRoundedRect(roll.x + 4, roll.y + 4, roll.width - 8, 52, 26);
  g.fillStyle(PAPER).fillRoundedRect(roll.x + 4, roll.y + 4, roll.width - 8, 34, 17);
  const end = { x: roll.x + roll.width - 24, y: roll.y + 30 };
  g.fillStyle(COLORS.ink).fillEllipse(end.x, end.y, 32, 46);
  g.fillStyle(0xa8794a).fillEllipse(end.x, end.y, 25, 39);
  g.fillStyle(COLORS.ink).fillEllipse(end.x, end.y, 12, 21);
}
