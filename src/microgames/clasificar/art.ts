import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import type { BunKind, BunLook } from './logic';
import goodUrl from './assets/clasificar_bueno.webp';
import toastedUrl from './assets/clasificar_tostado.webp';
import burntUrl from './assets/clasificar_quemado.webp';
import oddUrl from './assets/clasificar_raro.webp';
import basketUrl from './assets/clasificar_cesto.webp';
import trashUrl from './assets/clasificar_cubo.webp';
import toiletUrl from './assets/clasificar_vater.webp';
import slatUrl from './assets/clasificar_liston.webp';
import railUrl from './assets/clasificar_barra.webp';

/**
 * Dibujos de "¡Clasifica!". Bollos, cesto, cubo y váter son imágenes; las caras que cambian y los efectos se
 * pintan encima por código. Cada pieza es un contenedor: moverla, girarla o aplastarla es cosa de la vista.
 */

type Graphics = Phaser.GameObjects.Graphics;
type Image = Phaser.GameObjects.Image;

const ART = {
  good: 'clasificar-bueno',
  toasted: 'clasificar-tostado',
  burnt: 'clasificar-quemado',
  odd: 'clasificar-raro',
  basket: 'clasificar-cesto',
  trash: 'clasificar-cubo',
  toilet: 'clasificar-vater',
  slat: 'clasificar-liston',
  rail: 'clasificar-barra',
};

export function preloadSorting(scene: Phaser.Scene): void {
  scene.load.image(ART.good, goodUrl);
  scene.load.image(ART.toasted, toastedUrl);
  scene.load.image(ART.burnt, burntUrl);
  scene.load.image(ART.odd, oddUrl);
  scene.load.image(ART.basket, basketUrl);
  scene.load.image(ART.trash, trashUrl);
  scene.load.image(ART.toilet, toiletUrl);
  scene.load.image(ART.slat, slatUrl);
  scene.load.image(ART.rail, railUrl);
}

/** Cada cuánto va un listón (en px de juego). */
const SLAT = { step: 26 };

export interface Belt {
  readonly root: Phaser.GameObjects.Container;
  /** Lo que ha corrido la cinta hacia arriba, en px. */
  roll(distance: number): void;
}

/**
 * La cinta, centrada en `x`, de `top` a `bottom`: listones que suben y una barra a cada lado. El que
 * asoma por un extremo se recorta: es más barato que una máscara, que además no sirve en contenedores.
 */
export function createBelt(scene: Phaser.Scene, x: number, top: number, bottom: number): Belt {
  const count = Math.ceil((bottom - top) / SLAT.step) + 1;
  const slats = Array.from({ length: count }, () =>
    scene.make.image({ key: ART.slat }, false).setScale(0.5),
  );
  const rails = [-1, 1].map((side) => {
    const rail = scene.make.image(
      { key: ART.rail, x: x + side * 86, y: (top + bottom) / 2 },
      false,
    );
    // El dibujo lleva 9 px de margen por arriba y por abajo.
    return rail.setScale(0.5, (bottom - top) / (rail.height - 18));
  });
  return {
    root: scene.add.container(0, 0, [...slats, ...rails]),
    roll(distance) {
      slats.forEach((slat, i) => {
        const y = top + i * SLAT.step - (distance % SLAT.step) + SLAT.step / 2;
        const edge = y - slat.height / 4;
        const from = Math.max(0, (top + 3 - edge) * 2);
        const to = Math.min(slat.height, (bottom - 3 - edge) * 2);
        slat.setPosition(x, y).setVisible(to > from);
        slat.setCrop(0, from, slat.width, Math.max(0, to - from));
      });
    },
  };
}

/** Una imagen y, encima, lo que cambia. */
export type Piece = Phaser.GameObjects.Container & {
  readonly image: Image;
  readonly ink: Graphics;
};

export function createPiece(scene: Phaser.Scene): Piece {
  const image = scene.make.image({ key: ART.good }, false).setScale(0.5);
  const ink = scene.make.graphics({}, false);
  return Object.assign(scene.add.container(0, 0, [image, ink]), { image, ink });
}

export const INK = 5;
export const CREAM = 0xf7dcc0;
export const RED = 0xb04a34;
export const GOLD = 0xe0c060;
export const SICK = 0x8fae5a;
export const MUCK = 0x6e4528;
export const SOOT = 0x444046;
export const WHITE = 0xfffaf0;
const WATER = 0x7c9cb0;
const SICK_TINT = 0xb4d870;
const SOOT_TINT = 0x8a8088;

/** Media anchura y media altura de un bollo. */
export const BUN = { rx: 72, ry: 55 };

export type Face = 'calm' | 'scream' | 'cry';

/** El dibujo ya trae la cara tranquila; gritando o llorando, se le pinta otra boca encima. */
export function paintBun(
  piece: Piece,
  kind: BunKind,
  look: BunLook,
  face: Face = 'calm',
  lit = false,
): Piece {
  const { image } = piece;
  const g = piece.ink.clear();
  if (kind === 'burnt') {
    image.setTexture(ART.burnt);
    if (look === 'sugared') paintIcing(g);
    if (face !== 'calm') {
      g.fillStyle(CREAM).fillEllipse(0, 28, 50, 36);
      g.fillStyle(RED).fillEllipse(0, 29, 38, 25);
    }
    return piece;
  }
  if (kind === 'odd') {
    // El cuerpo va centrado: la sirena sobresale por arriba.
    image.setTexture(ART.odd).setOrigin(0.5, 0.63);
    if (lit) image.clearTint();
    else image.setTint(0xc8b0b0);
    if (face !== 'calm') g.fillStyle(COLORS.ink).fillEllipse(0, 34, 46, 26);
    if (lit) paintRays(g, 0, -80);
    return piece;
  }
  image.setTexture(look === 'toasted' ? ART.toasted : ART.good);
  if (face === 'calm') return piece;
  g.fillStyle(COLORS.ink).fillEllipse(0, 24, 58, 34);
  g.fillStyle(RED).fillEllipse(0, 33, 34, 12);
  if (face === 'cry') {
    g.fillStyle(WATER);
    for (const side of [-1, 1]) g.fillEllipse(side * 40, 12, 12, 30);
  }
  return piece;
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

/** Destellos de una sirena encendida. */
function paintRays(g: Graphics, x: number, y: number): void {
  g.lineStyle(5, GOLD);
  for (const side of [-1, 1]) {
    g.lineBetween(x + side * 30, y + 6, x + side * 46, y);
    g.lineBetween(x + side * 24, y - 8, x + side * 34, y - 20);
  }
}

export type BinFace = 'calm' | 'happy' | 'burp' | 'sick';

/** El cesto. El origen es el centro de su base; la boca queda a `BASKET.height`. */
export const BASKET = { height: 128 };

export function paintBasket(piece: Piece, face: BinFace): void {
  paintBin(piece, ART.basket, -66, face);
}

export const TRASH = { height: 150 };

export function paintTrash(piece: Piece, face: BinFace): void {
  paintBin(piece, ART.trash, -96, face);
}

function paintBin({ image, ink }: Piece, key: string, faceY: number, face: BinFace): void {
  image.setTexture(key).setOrigin(0.5, 0.97);
  if (face === 'sick') image.setTint(SICK_TINT);
  else image.clearTint();
  paintFace(ink.clear(), faceY, face);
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
export function paintToilet({ image, ink }: Piece, lit: boolean, soot: boolean): void {
  image.setTexture(ART.toilet).setOrigin(0.5, 0.625).setScale(0.34);
  if (soot) image.setTint(SOOT_TINT);
  else image.clearTint();
  ink.clear();
  if (lit) paintRays(ink, 0, -92);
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
