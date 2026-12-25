/**
 * Lo que de «Anoche» se dibuja por código: la calle y la fachada provisionales, el zapato y las
 * estrellitas. La fachada y el zapato se pueden cambiar por imágenes (ver `anocheLayout.ts`).
 */
import * as Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH } from '../../config';
import type { Rect } from '../coords';
import { BATHROOM, BEDROOM, DOOR, GROUND_Y } from './anocheLayout';

type Graphics = Phaser.GameObjects.Graphics;

/** Sobra por los lados y por abajo, para que la sacudida no enseñe el borde. */
const MARGIN = 24;
const LEFT = -(MAX_GAME_WIDTH - GAME_WIDTH) / 2 - MARGIN;
const WIDTH = MAX_GAME_WIDTH + MARGIN * 2;

/** Colores de noche: la paleta cálida, apagada y azulada. */
const NIGHT = {
  skyTop: 0x11152a,
  skyLow: 0x34426a,
  moon: 0xf2ead0,
  far: 0x1d2440,
  plaster: 0x6b6278,
  beam: 0x2e2230,
  roof: 0x452b39,
  roofLine: 0x2b1a27,
  stone: 0x55506a,
  wood: 0x4a2f2a,
  pavement: 0x55536b,
  cobble: 0x3b3a52,
};

function box(g: Graphics, rect: Rect, color: number, border = 4): void {
  const { x, y, width, height } = rect;
  g.fillStyle(COLORS.ink).fillRect(x - border, y - border, width + border * 2, height + border * 2);
  g.fillStyle(color).fillRect(x, y, width, height);
}

function quad(g: Graphics, color: number, points: [number, number][]): void {
  const path = points.map(([x, y]) => new Phaser.Math.Vector2(x, y));
  g.fillStyle(color).fillPoints(path, true);
  g.lineStyle(4, COLORS.ink).strokePoints(path, true, true);
}

export function drawSky(g: Graphics): void {
  g.fillGradientStyle(NIGHT.skyTop, NIGHT.skyTop, NIGHT.skyLow, NIGHT.skyLow);
  g.fillRect(LEFT, -MARGIN, WIDTH, GAME_HEIGHT + MARGIN * 2);
  for (let i = 0; i < 60; i++) {
    const x = LEFT + ((i * 197.3) % WIDTH);
    const y = (i * 71.9) % 250;
    g.fillStyle(NIGHT.moon, 0.35 + (i % 3) * 0.2).fillCircle(x, y, 1 + (i % 2));
  }
  g.fillStyle(NIGHT.moon, 0.12).fillCircle(150, 170, 62);
  g.fillStyle(COLORS.ink).fillCircle(150, 170, 39);
  g.fillStyle(NIGHT.moon).fillCircle(150, 170, 36);
  for (const [x, y, r] of [
    [138, 160, 8],
    [165, 178, 6],
    [146, 188, 4],
  ] as const) {
    g.fillStyle(NIGHT.plaster, 0.3).fillCircle(x, y, r);
  }
}

/** La calle: casas vecinas, farola, la panadería, la acera y los adoquines. */
export function drawFacade(g: Graphics): void {
  drawNeighbours(g);
  drawBakery(g);
  drawStreet(g);
  drawLamp(g, 196);
}

function drawNeighbours(g: Graphics): void {
  for (const [x, width, top] of [
    [LEFT, 190, 290],
    [46, 130, 345],
    [885, 100, 330],
    [978, 140, 265],
  ] as const) {
    quad(g, NIGHT.far, [
      [x, GROUND_Y],
      [x, top],
      [x + width / 2, top - 58],
      [x + width, top],
      [x + width, GROUND_Y],
    ]);
    // Una ventana apagada en cada una.
    box(g, { x: x + width / 2 - 14, y: top + 24, width: 28, height: 34 }, NIGHT.skyTop, 3);
    g.fillStyle(NIGHT.far).fillRect(x + width / 2 - 2, top + 24, 4, 34);
  }
}

function drawBakery(g: Graphics): void {
  const house = { x: 292, y: 178, width: 566, height: GROUND_Y - 178 };
  // Chimenea, detrás del tejado.
  box(g, { x: 752, y: 130, width: 36, height: 50 }, NIGHT.stone);
  box(g, { x: 746, y: 122, width: 48, height: 12 }, NIGHT.roof);
  box(g, house, NIGHT.plaster);
  quad(g, NIGHT.roof, [
    [262, 182],
    [330, 140],
    [820, 140],
    [888, 182],
  ]);
  g.lineStyle(2, NIGHT.roofLine);
  for (let row = 0; row < 3; row++) {
    const y = 150 + row * 11;
    g.lineBetween(314 - row * 15, y, 836 + row * 15, y);
    for (let x = 330 + (row % 2) * 13; x < 830; x += 26) g.lineBetween(x, y, x - 4, y + 11);
  }
  // Vigas a la vista.
  const beam = (x: number, y: number, width: number, height: number) =>
    box(g, { x, y, width, height }, NIGHT.beam, 2);
  beam(292, 180, 566, 6);
  beam(292, BEDROOM.y + BEDROOM.height + 14, 340, 9);
  for (const x of [296, 846]) beam(x, 186, 10, GROUND_Y - 186);
  g.lineStyle(9, NIGHT.beam);
  g.lineBetween(308, 188, BEDROOM.x - 16, 312);
  g.lineBetween(674, 188, 740, 300);
  g.lineBetween(842, 188, 776, 300);
  // Zócalo de piedra.
  for (let x = 292; x < 850; x += 46) box(g, { x, y: 484, width: 44, height: 21 }, NIGHT.stone, 2);
  drawDoor(g);
  drawWindow(g, BEDROOM);
  drawWindow(g, BATHROOM);
  drawShopWindow(g);
  drawSign(g);
}

/** El marco de una ventana; lo de dentro lo pinta la vista, según haya luz o no. */
function drawWindow(g: Graphics, { x, y, width, height }: Rect): void {
  box(g, { x: x - 9, y: y - 9, width: width + 18, height: height + 18 }, NIGHT.wood);
  g.fillStyle(COLORS.ink).fillRect(x - 2, y - 2, width + 4, height + 4);
  box(g, { x: x - 16, y: y + height + 8, width: width + 32, height: 11 }, NIGHT.stone, 3);
}

function drawDoor(g: Graphics): void {
  const { x, y, width, height } = DOOR;
  const arch = (radius: number) => ({ tl: radius, tr: radius, bl: 0, br: 0 });
  g.fillStyle(COLORS.ink).fillRoundedRect(x - 10, y - 10, width + 20, height + 12, arch(26));
  g.fillStyle(NIGHT.stone).fillRoundedRect(x - 6, y - 6, width + 12, height + 8, arch(22));
  g.fillStyle(COLORS.ink).fillRoundedRect(x, y, width, height, arch(18));
  g.fillStyle(NIGHT.wood).fillRoundedRect(x + 4, y + 4, width - 8, height - 4, arch(15));
  g.lineStyle(3, COLORS.ink, 0.8);
  for (let plank = x + 30; plank < x + width - 8; plank += 24) {
    g.lineBetween(plank, y + 6, plank, y + height);
  }
  g.fillStyle(COLORS.ink).fillCircle(x + width - 24, y + 76, 8);
  g.fillStyle(COLORS.counterEdge).fillCircle(x + width - 24, y + 76, 5);
}

/** El escaparate del pan, a oscuras. */
function drawShopWindow(g: Graphics): void {
  const pane = { x: 316, y: 388, width: 70, height: 80 };
  box(g, pane, NIGHT.skyTop, 6);
  g.fillStyle(NIGHT.beam).fillRect(pane.x, pane.y + 48, pane.width, 5);
  for (const [x, y] of [
    [336, 428],
    [366, 428],
    [350, 460],
  ] as const) {
    g.fillStyle(NIGHT.wood).fillEllipse(x, y, 28, 17);
  }
}

/** La muestra con una hogaza, colgada junto a la puerta. */
function drawSign(g: Graphics): void {
  g.lineStyle(5, COLORS.ink).lineBetween(560, 372, 600, 372).lineBetween(586, 372, 586, 386);
  g.fillStyle(COLORS.ink).fillCircle(586, 412, 29);
  g.fillStyle(NIGHT.wood).fillCircle(586, 412, 25);
  g.fillStyle(COLORS.ink).fillEllipse(586, 414, 38, 24);
  g.fillStyle(0xb8925a).fillEllipse(586, 414, 33, 19);
  g.lineStyle(3, COLORS.ink).lineBetween(578, 408, 582, 418).lineBetween(588, 407, 592, 417);
}

function drawStreet(g: Graphics): void {
  g.fillStyle(COLORS.ink).fillRect(LEFT, GROUND_Y - 3, WIDTH, 3);
  g.fillStyle(NIGHT.pavement).fillRect(LEFT, GROUND_Y, WIDTH, 14);
  g.fillStyle(COLORS.ink).fillRect(LEFT, GROUND_Y + 14, WIDTH, 4);
  g.fillStyle(NIGHT.cobble).fillRect(LEFT, GROUND_Y + 18, WIDTH, GAME_HEIGHT - GROUND_Y);
  g.lineStyle(2, COLORS.ink, 0.55);
  for (let row = 0; row < 2; row++) {
    const y = GROUND_Y + 27 + row * 13;
    for (let x = LEFT + (row % 2) * 22; x < LEFT + WIDTH; x += 44) g.strokeEllipse(x, y, 40, 12);
  }
}

function drawLamp(g: Graphics, x: number): void {
  g.fillStyle(0xf2c75c, 0.1).fillCircle(x, 300, 74);
  g.fillStyle(0xf2c75c, 0.14).fillCircle(x, 300, 46);
  box(g, { x: x - 4, y: 322, width: 8, height: GROUND_Y - 318 }, NIGHT.beam, 3);
  box(g, { x: x - 13, y: GROUND_Y - 2, width: 26, height: 10 }, NIGHT.beam, 3);
  quad(g, 0xf2c75c, [
    [x - 15, 284],
    [x + 15, 284],
    [x + 9, 322],
    [x - 9, 322],
  ]);
  quad(g, NIGHT.beam, [
    [x - 20, 284],
    [x, 268],
    [x + 20, 284],
  ]);
}

/** El zapato que se le cae, visto de lado; (x, y) es el centro de la suela. */
export function drawShoe(g: Graphics, x: number, y: number, tilt: number): void {
  g.setPosition(x, y).setRotation(tilt).setScale(1.2).clear();
  // Filo claro: es lo que queda para los finales y tiene que verse sobre la calle.
  g.fillStyle(COLORS.flour).fillRoundedRect(-30, -13, 60, 20, 9);
  g.fillStyle(COLORS.flour).fillRoundedRect(-28, -28, 33, 26, 10);
  g.fillStyle(COLORS.ink).fillRoundedRect(-27, -10, 54, 14, 6);
  g.fillStyle(COLORS.ink).fillRoundedRect(-25, -25, 27, 20, 8);
  g.fillStyle(0x9a5c32).fillRoundedRect(-21, -21, 19, 16, 6);
  g.fillStyle(0x9a5c32).fillRoundedRect(-21, -12, 44, 11, 5);
  g.fillStyle(0x5a321e).fillRect(-23, -1, 46, 3);
  g.lineStyle(2, COLORS.ink).lineBetween(-4, -13, 5, -8).lineBetween(1, -15, 10, -10);
}

/** Una estrella de cómic, amarilla con tinta. */
export function drawStar(g: Graphics, x: number, y: number, radius: number, turn: number): void {
  const points = (size: number) =>
    Array.from({ length: 10 }, (_, i) => {
      const angle = turn + (i / 10) * Math.PI * 2;
      const reach = i % 2 ? size * 0.45 : size;
      return new Phaser.Math.Vector2(x + Math.sin(angle) * reach, y - Math.cos(angle) * reach);
    });
  g.fillStyle(COLORS.ink).fillPoints(points(radius + 4), true);
  g.fillStyle(COLORS.timer).fillPoints(points(radius), true);
}
