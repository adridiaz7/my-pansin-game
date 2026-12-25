/** Los dibujos de «Tacha la frase», todos por código: la bellota, lo que cae, el ladrón y la pluma. */
import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { ACORN } from './layout';

const INK = 4;
const SHELL = { fill: 0x9e6038, shine: 0xc98d5c, dark: 0x6b3a22 };
/**
 * Las siete piezas, de abajo arriba: alto de cada una y color. La punta de cáscara, los tres chocolates,
 * la crema de caramelo, el borde de la cáscara y el sombrerete.
 */
const LAYERS = [
  { height: 44, fill: SHELL.fill, shine: SHELL.shine },
  { height: 26, fill: 0x4a2819, shine: 0x6b3a22 },
  { height: 26, fill: 0x8a5232, shine: 0xb0744a },
  { height: 26, fill: 0xf0dcb4, shine: 0xfff2d6 },
  { height: 30, fill: 0xe09a30, shine: 0xf6c860 },
  { height: 14, fill: SHELL.fill, shine: SHELL.shine },
  { height: 42, fill: SHELL.dark, shine: SHELL.fill },
] as const;
const CAP = LAYERS.length - 1;
const BODY_HEIGHT = LAYERS.slice(0, CAP).reduce((sum, { height }) => sum + height, 0);

const vector = (x: number, y: number) => new Phaser.Math.Vector2(x, y);

/** La mitad de ancho de la bellota a tantos píxeles de la punta. */
const halfAt = (height: number) =>
  (ACORN.width / 2) * Math.sin(Math.min(1, (height + 4) / 100) * (Math.PI / 2)) ** 0.8;

/** El contorno de una pieza, con el origen en su centro. */
function outline(index: number): { points: Phaser.Math.Vector2[]; y: number } {
  const below = LAYERS.slice(0, index).reduce((sum, { height }) => sum + height, 0);
  const { height } = LAYERS[index]!;
  const half = height / 2;
  const y = ACORN.bottom - below - half;
  if (index === CAP) {
    const wide = ACORN.width / 2 + 14;
    const dome = Array.from({ length: 13 }, (_, i) => {
      const angle = Math.PI + (i / 12) * Math.PI;
      return vector(Math.cos(angle) * wide, half + Math.sin(angle) * height);
    });
    return { points: dome, y };
  }
  const steps = 8;
  const side = Array.from({ length: steps + 1 }, (_, i) => {
    const up = (i / steps) * height;
    return vector(halfAt(below + up), half - up);
  });
  return { points: [...side, ...side.map(({ x, y }) => vector(-x, y)).reverse()], y };
}

/** Dónde está el centro de cada pieza. */
export const LAYER_Y = LAYERS.map((_, i) => outline(i).y);
export const ACORN_TOP = ACORN.bottom - BODY_HEIGHT - LAYERS[CAP]!.height;

export interface Piece {
  full: Phaser.GameObjects.Graphics;
  ghost: Phaser.GameObjects.Graphics;
}

export function drawPiece(scene: Phaser.Scene, index: number): Piece {
  const { points, y } = outline(index);
  const { fill, shine, height } = LAYERS[index]!;
  const ghost = scene.add.graphics().setPosition(ACORN.x, y);
  ghost.fillStyle(COLORS.ink, 0.16).fillPoints(points, true);
  ghost.lineStyle(2, COLORS.flour, 0.55).strokePoints(points, true, true);

  const full = scene.add.graphics().setPosition(ACORN.x, y);
  full.fillStyle(fill).fillPoints(points, true);
  // El brillo, a la izquierda, como en los demás dibujos.
  const wide = Math.max(...points.map(({ x }) => x));
  full.fillStyle(shine).fillEllipse(-wide * 0.48, index === CAP ? 0 : -1, wide * 0.3, height * 0.4);
  if (index === CAP) {
    // Las escamas del sombrerete y el rabito.
    full.lineStyle(2, COLORS.ink, 0.7);
    for (let row = 0; row < 3; row++)
      for (let x = -80 + row * 9; x <= 80; x += 22) {
        const dy = 14 - row * 11;
        if (Math.abs(x) < 96 - row * 24) full.strokeTriangle(x - 7, dy, x, dy - 8, x + 7, dy);
      }
    full.lineStyle(13, COLORS.ink).lineBetween(0, -height / 2, 8, -height / 2 - 14);
    full.lineStyle(6, SHELL.shine).lineBetween(0, -height / 2, 7, -height / 2 - 12);
  }
  if (index === 4) {
    // La crema gotea.
    for (const x of [-42, 8, 54]) full.fillStyle(fill).fillEllipse(x, height / 2 + 3, 12, 16);
  }
  full.lineStyle(INK, COLORS.ink).strokePoints(points, true, true);
  return { full, ghost };
}

/** Lo que se cumple y cae. Las que no tienen dibujo propio son un bulto de tinta. */
export function drawThing(g: Phaser.GameObjects.Graphics, word: string): void {
  g.clear();
  const block = (x: number, y: number, width: number, height: number, color: number) => {
    g.fillStyle(COLORS.ink).fillRect(x - INK, y - INK, width + INK * 2, height + INK * 2);
    g.fillStyle(color).fillRect(x, y, width, height);
  };
  if (word === 'piano') {
    block(-80, 30, 12, 34, 0x2c211d);
    block(68, 30, 12, 34, 0x2c211d);
    block(-90, -52, 180, 84, 0x2c211d);
    block(-82, 4, 164, 22, 0xf7dcc0);
    g.fillStyle(COLORS.ink);
    for (let x = -72; x < 76; x += 17) g.fillRect(x, 4, 8, 13);
    return;
  }
  if (word === 'yunque') {
    const shape = [
      [-100, -44],
      [62, -44],
      [62, -12],
      [28, -6],
      [34, 24],
      [58, 48],
      [-52, 48],
      [-30, 22],
      [-26, -6],
      [-64, -14],
    ].map(([x, y]) => vector(x!, y!));
    g.fillStyle(0x7d8288).fillPoints(shape, true);
    g.fillStyle(0xb9bcc0).fillRect(-78, -40, 134, 9);
    g.lineStyle(INK + 1, COLORS.ink).strokePoints(shape, true, true);
    return;
  }
  const blot = Array.from({ length: 22 }, (_, i) => {
    const angle = (i / 22) * Math.PI * 2;
    const radius = i % 2 ? 1 : 1.24;
    return vector(Math.cos(angle) * 74 * radius, Math.sin(angle) * 46 * radius);
  });
  g.fillStyle(0x4a3a6a).fillPoints(blot, true);
  g.lineStyle(INK + 1, COLORS.ink).strokePoints(blot, true, true);
}

/** El ladrón: un bicho de tinta con antifaz. Quién es lo dice su cartel. */
export function drawThief(g: Phaser.GameObjects.Graphics): void {
  g.clear();
  const ball = (x: number, y: number, width: number, height: number, color: number) => {
    g.fillStyle(COLORS.ink).fillEllipse(x, y, width + INK * 2, height + INK * 2);
    g.fillStyle(color).fillEllipse(x, y, width, height);
  };
  ball(34, 8, 30, 46, 0x5b6470);
  for (const x of [-18, 16]) ball(x, 30, 20, 14, 0x3d434c);
  for (const x of [-24, 20]) ball(x, -30, 20, 26, 0x5b6470);
  ball(-2, 0, 68, 62, 0x8a939e);
  g.fillStyle(COLORS.ink).fillRoundedRect(-34, -18, 58, 20, 9);
  for (const x of [-20, 6]) {
    g.fillStyle(COLORS.flour).fillCircle(x, -8, 6);
    g.fillStyle(COLORS.ink).fillCircle(x - 2, -8, 3);
  }
  ball(-14, 10, 12, 9, 0x2c211d);
}

/** La pluma, con la punta en el origen. */
export function drawQuill(g: Phaser.GameObjects.Graphics): void {
  const feather = [
    [7, -16],
    [14, -42],
    [34, -66],
    [58, -76],
    [48, -52],
    [30, -30],
  ].map(([x, y]) => vector(x!, y!));
  g.lineStyle(7, COLORS.ink).lineBetween(0, 0, 46, -64);
  g.fillStyle(COLORS.flour).fillPoints(feather, true);
  g.lineStyle(3, COLORS.ink).strokePoints(feather, true, true);
  g.lineStyle(2, COLORS.button).lineBetween(8, -12, 50, -68);
  g.fillStyle(COLORS.ink).fillTriangle(0, 0, 4, -13, 12, -8);
}
