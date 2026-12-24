import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import type { BunKind, BunLook } from './logic';

/**
 * Dibujo provisional de "¡Clasifica!", por código. Cada función pinta en el origen de su `Graphics`:
 * moverlo, girarlo o aplastarlo es cosa de la vista.
 */

type Graphics = Phaser.GameObjects.Graphics;

export const INK = 5;
export const CREAM = 0xf7dcc0;
export const RED = 0xb04a34;
export const GOLD = 0xe0c060;
export const SICK = 0x8fae5a;
export const MUCK = 0x6e4528;
export const SOOT = 0x444046;
export const WHITE = 0xfffaf0;
const CRUST = { plain: 0xc4924f, toasted: 0x8c5a32, sugared: 0xc4924f };
const CHAR = 0x24150f;
const WATER = 0x7c9cb0;
const METAL = 0x8f8b86;
const METAL_DARK = 0x5e5a5e;
const WICKER = 0x8c5a32;

/** Media anchura y media altura de un bollo. */
export const BUN = { rx: 72, ry: 55 };

export type Face = 'calm' | 'scream' | 'cry';

export function paintBun(
  g: Graphics,
  kind: BunKind,
  look: BunLook,
  face: Face = 'calm',
  lit = false,
): Graphics {
  g.clear();
  if (kind === 'burnt') paintBurnt(g, look, face);
  else if (kind === 'good') paintGood(g, look, face);
  else paintOdd(g, face, lit);
  return g;
}

/** Bueno: redondo, liso y sonriente. */
function paintGood(g: Graphics, look: BunLook, face: Face): void {
  const { rx, ry } = BUN;
  g.fillStyle(CRUST[look]).fillEllipse(0, 0, rx * 2, ry * 2);
  g.fillStyle(WHITE, 0.3).fillEllipse(-22, -30, 58, 20);
  g.lineStyle(INK, COLORS.ink).strokeEllipse(0, 0, rx * 2, ry * 2);
  for (const side of [-1, 1]) {
    g.fillStyle(CREAM).fillCircle(side * 24, -6, 12);
    g.fillStyle(COLORS.ink).fillCircle(side * 24, -5, 6);
    g.fillStyle(RED, 0.55).fillEllipse(side * 45, 12, 22, 12);
  }
  g.lineStyle(INK, COLORS.ink);
  if (face === 'scream') g.fillStyle(COLORS.ink).fillEllipse(0, 24, 30, 24);
  else if (face === 'cry') {
    arc(g, 0, 34, 16, 205, 335);
    g.fillStyle(WATER);
    for (const side of [-1, 1]) g.fillEllipse(side * 30, 18, 10, 22);
  } else arc(g, 0, 10, 20, 25, 155);
}

/** Quemado: negro, de borde dentado y con los ojos en X. La silueta basta para reconocerlo. */
function paintBurnt(g: Graphics, look: BunLook, face: Face): void {
  const { rx, ry } = BUN;
  const spikes = Array.from({ length: 28 }, (_, i) => {
    const angle = (i / 28) * Math.PI * 2;
    const reach = i % 2 === 0 ? 1.1 : 0.84;
    return new Phaser.Math.Vector2(Math.cos(angle) * rx * reach, Math.sin(angle) * ry * reach);
  });
  g.fillStyle(CHAR).fillPoints(spikes, true);
  g.lineStyle(INK, COLORS.ink).strokePoints(spikes, true, true);
  g.fillStyle(SOOT).fillCircle(-40, 14, 7).fillCircle(38, -22, 5).fillCircle(30, 28, 6);
  if (look === 'sugared') paintIcing(g);
  g.lineStyle(7, CREAM);
  for (const side of [-1, 1]) {
    const x = side * 24;
    g.lineBetween(x - 9, -10, x + 9, 8).lineBetween(x - 9, 8, x + 9, -10);
  }
  if (face === 'scream') {
    g.fillStyle(CREAM).fillEllipse(0, 28, 38, 34);
    g.fillStyle(RED).fillEllipse(0, 29, 28, 24);
  } else {
    g.lineStyle(5, CREAM);
    g.beginPath().moveTo(-22, 30).lineTo(-11, 23).lineTo(0, 30).lineTo(11, 23).lineTo(22, 30);
    g.strokePath();
  }
}

/** El disfraz: un quemado con glaseado, a ver si cuela. */
function paintIcing(g: Graphics): void {
  g.fillStyle(WHITE);
  g.fillEllipse(0, -34, 96, 34);
  for (const [x, length] of [
    [-42, 28],
    [-8, 18],
    [42, 32],
  ] as const)
    g.fillRoundedRect(x - 7, -34, 14, length, 7);
  for (const [x, y, color] of [
    [-24, -40, RED],
    [4, -30, GOLD],
    [26, -42, SICK],
  ] as const)
    g.fillStyle(color).fillRoundedRect(x, y, 12, 5, 2);
}

/** El sospechoso: ojos de loco y una sirena. Cambia de color al parpadear. */
function paintOdd(g: Graphics, face: Face, lit: boolean): void {
  const { rx, ry } = BUN;
  g.fillStyle(lit ? GOLD : RED).fillEllipse(0, 0, rx * 2, ry * 2);
  g.lineStyle(INK, COLORS.ink).strokeEllipse(0, 0, rx * 2, ry * 2);
  for (const side of [-1, 1]) {
    g.fillStyle(WHITE).fillCircle(side * 24, -4, 17);
    g.lineStyle(3, COLORS.ink)
      .strokeCircle(side * 24, -4, 17)
      .strokeCircle(side * 24, -4, 9);
    g.fillStyle(COLORS.ink).fillCircle(side * 24, -4, 3);
  }
  if (face === 'scream') g.fillStyle(COLORS.ink).fillEllipse(0, 30, 34, 24);
  else {
    g.lineStyle(INK, COLORS.ink).beginPath();
    g.moveTo(-28, 26).lineTo(-14, 36).lineTo(0, 26).lineTo(14, 36).lineTo(28, 26).strokePath();
  }
  paintSiren(g, 0, -ry, lit);
}

export function paintSiren(g: Graphics, x: number, y: number, lit: boolean): void {
  g.fillStyle(lit ? WHITE : RED);
  g.slice(x, y - 6, 20, Math.PI, 0).fillPath();
  g.lineStyle(4, COLORS.ink);
  g.beginPath()
    .arc(x, y - 6, 20, Math.PI, 0)
    .closePath()
    .strokePath();
  g.fillStyle(METAL_DARK).fillRoundedRect(x - 26, y - 8, 52, 12, 4);
  g.strokeRoundedRect(x - 26, y - 8, 52, 12, 4);
  if (!lit) return;
  g.lineStyle(5, GOLD);
  for (const side of [-1, 1]) {
    g.lineBetween(x + side * 30, y - 16, x + side * 46, y - 22);
    g.lineBetween(x + side * 24, y - 30, x + side * 34, y - 42);
  }
}

export type BinFace = 'calm' | 'happy' | 'burp' | 'sick';

/** El cesto. El origen es el centro de su base; la boca queda a `BASKET.height`. */
export const BASKET = { width: 180, height: 116 };

export function paintBasket(g: Graphics, face: BinFace): void {
  const half = BASKET.width / 2;
  const top = -BASKET.height;
  const body = [
    new Phaser.Math.Vector2(-half, top + 14),
    new Phaser.Math.Vector2(half, top + 14),
    new Phaser.Math.Vector2(half - 20, 0),
    new Phaser.Math.Vector2(-half + 20, 0),
  ];
  g.clear().fillStyle(face === 'sick' ? SICK : WICKER);
  g.fillPoints(body, true);
  g.lineStyle(INK, COLORS.ink).strokePoints(body, true, true);
  g.lineStyle(3, MUCK);
  for (let x = -60; x <= 60; x += 24) g.lineBetween(x, top + 22, x * 0.85, -8);
  g.fillStyle(CRUST.plain).fillRoundedRect(-half - 4, top, BASKET.width + 8, 18, 9);
  g.lineStyle(INK, COLORS.ink).strokeRoundedRect(-half - 4, top, BASKET.width + 8, 18, 9);
  paintFace(g, top + 36, face);
}

export const TRASH = { width: 144, height: 140 };

export function paintTrash(g: Graphics, face: BinFace): void {
  const half = TRASH.width / 2;
  const top = -TRASH.height;
  g.clear().fillStyle(face === 'sick' ? SICK : METAL);
  g.fillRoundedRect(-half, top, TRASH.width, TRASH.height, 14);
  g.fillStyle(WHITE, 0.25).fillRect(-half + 12, top + 10, 14, TRASH.height - 24);
  g.lineStyle(3, METAL_DARK);
  for (const x of [-44, 44]) g.lineBetween(x, top + 12, x, -10);
  g.lineStyle(INK, COLORS.ink).strokeRoundedRect(-half, top, TRASH.width, TRASH.height, 14);
  paintFace(g, top + 28, face);
}

/** La tapa, con el origen en su bisagra: así se abre al girarla. */
export function paintLid(g: Graphics): void {
  g.clear().fillStyle(METAL_DARK);
  g.fillRoundedRect(-TRASH.width - 6, -16, TRASH.width + 12, 18, 8);
  g.fillRoundedRect(-TRASH.width / 2 - 20, -28, 40, 14, 6);
  g.lineStyle(INK, COLORS.ink).strokeRoundedRect(-TRASH.width - 6, -16, TRASH.width + 12, 18, 8);
  g.strokeRoundedRect(-TRASH.width / 2 - 20, -28, 40, 14, 6);
}

/** Ojos y boca de un cubo, a la altura `y`. */
function paintFace(g: Graphics, y: number, face: BinFace): void {
  for (const side of [-1, 1]) {
    const x = side * 30;
    if (face === 'happy' || face === 'burp') {
      g.lineStyle(5, COLORS.ink);
      arc(g, x, y + 6, 11, 200, 340);
      continue;
    }
    g.fillStyle(WHITE).fillCircle(x, y, 11);
    g.lineStyle(3, COLORS.ink).strokeCircle(x, y, 11);
    if (face === 'sick')
      g.lineBetween(x - 7, y - 7, x + 7, y + 7).lineBetween(x - 7, y + 7, x + 7, y - 7);
    else g.fillStyle(COLORS.ink).fillCircle(x - side * 3, y + 1, 4);
  }
  g.lineStyle(5, COLORS.ink);
  if (face === 'sick') {
    g.fillStyle(COLORS.ink).fillEllipse(0, y + 21, 36, 16);
    g.fillStyle(RED).fillRoundedRect(-9, y + 20, 18, 24, 9);
  } else if (face === 'burp') {
    g.fillStyle(COLORS.ink).fillEllipse(0, y + 24, 40, 30);
    g.fillStyle(RED).fillEllipse(0, y + 31, 24, 12);
  } else arc(g, 0, y + 10, 13, 30, 150);
}

/** Etiqueta del cubo: el bollo que admite, sin una palabra. */
export function paintSign(g: Graphics, width: number): void {
  g.fillStyle(CREAM).fillRoundedRect(-width / 2, -27, width, 54, 10);
  g.lineStyle(4, COLORS.ink).strokeRoundedRect(-width / 2, -27, width, 54, 10);
}

/** El váter. El origen es el centro de la taza, donde caen las cosas. */
export function paintToilet(g: Graphics, lit: boolean, soot: boolean): void {
  g.clear().lineStyle(INK, COLORS.ink);
  const tank = soot ? SOOT : WHITE;
  g.fillStyle(tank).fillRoundedRect(-58, -82, 116, 66, 12);
  g.strokeRoundedRect(-58, -82, 116, 66, 12);
  const bowl = [
    new Phaser.Math.Vector2(-66, 0),
    new Phaser.Math.Vector2(66, 0),
    new Phaser.Math.Vector2(34, 34),
    new Phaser.Math.Vector2(-34, 34),
  ];
  g.fillStyle(tank).fillPoints(bowl, true).strokePoints(bowl, true, true);
  g.fillStyle(WHITE).fillEllipse(0, 0, 140, 34).strokeEllipse(0, 0, 140, 34);
  g.fillStyle(WATER).fillEllipse(0, 1, 104, 20).strokeEllipse(0, 1, 104, 20);
  paintSiren(g, 0, -52, lit);
}

/** La cadena, colgando de la cisterna. */
export function paintChain(g: Graphics): void {
  g.lineStyle(3, COLORS.ink).lineBetween(0, 0, 0, 34);
  for (let y = 6; y <= 30; y += 8) g.fillStyle(GOLD).fillCircle(0, y, 3.5);
  g.fillStyle(GOLD).fillRoundedRect(-8, 34, 16, 18, 7);
  g.lineStyle(3, COLORS.ink).strokeRoundedRect(-8, 34, 16, 18, 7);
}

export function paintBurst(g: Graphics, radius: number): void {
  const ring = (size: number) =>
    Array.from({ length: 22 }, (_, i) => {
      const angle = (i / 22) * Math.PI * 2;
      const reach = i % 2 === 0 ? size : size * 0.58;
      return new Phaser.Math.Vector2(Math.cos(angle) * reach, Math.sin(angle) * reach);
    });
  g.fillStyle(RED).fillPoints(ring(radius), true);
  g.lineStyle(INK, COLORS.ink).strokePoints(ring(radius), true, true);
  g.fillStyle(GOLD).fillPoints(ring(radius * 0.66), true);
  g.fillStyle(CREAM).fillCircle(0, 0, radius * 0.24);
}

export function paintHeart(g: Graphics): void {
  g.fillStyle(COLORS.ink).fillCircle(-7, -4, 11).fillCircle(7, -4, 11);
  g.fillTriangle(-17, 0, 17, 0, 0, 20);
  g.fillStyle(RED).fillCircle(-7, -4, 7).fillCircle(7, -4, 7);
  g.fillTriangle(-12, 0, 12, 0, 0, 14);
}

/** Flecha que apunta a la derecha; se gira para señalar cada cubo. */
export function paintArrow(g: Graphics): void {
  const points = [
    [-22, -8],
    [0, -8],
    [0, -20],
    [24, 0],
    [0, 20],
    [0, 8],
    [-22, 8],
  ].map(([x, y]) => new Phaser.Math.Vector2(x, y));
  g.fillStyle(GOLD).fillPoints(points, true);
  g.lineStyle(4, COLORS.ink).strokePoints(points, true, true);
}

/** Arco abierto, en grados. */
function arc(g: Graphics, x: number, y: number, radius: number, from: number, to: number): void {
  g.beginPath()
    .arc(x, y, radius, Phaser.Math.DegToRad(from), Phaser.Math.DegToRad(to))
    .strokePath();
}
