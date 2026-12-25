/** Los dibujos de «Ramen contra ventanas», todos por código: los ingredientes, el cuenco y lo que lleva. */
import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { drawBox, inkText } from '../../ui/day/panelParts';
import { BOWL } from './layout';
import type { Ingredient } from './logic';

type G = Phaser.GameObjects.Graphics;

export const GREY = 0xa79f96;
export const WINDOW = 0xd9d4cc;
export const TITLE_BARS = [0x3f5f9e, 0x7a4a9e, 0x2f7d74, 0xb04a34] as const;

const INK = 4;
const BROTH = { fill: 0xd98a2b, shine: 0xf2b552 };
const NOODLE = 0xf6d66b;
const NORI = { fill: 0x274a2c, shine: 0x4d7a45 };
const PINK = 0xe0607e;
const WHITE = 0xfff6e6;

const vector = (x: number, y: number) => new Phaser.Math.Vector2(x, y);

function shape(g: G, points: Phaser.Math.Vector2[], fill: number) {
  g.fillStyle(fill).fillPoints(points, true);
  g.lineStyle(INK, COLORS.ink).strokePoints(points, true, true);
}

function oval(g: G, x: number, y: number, width: number, height: number, fill: number) {
  g.fillStyle(COLORS.ink).fillEllipse(x, y, width + INK * 2, height + INK * 2);
  g.fillStyle(fill).fillEllipse(x, y, width, height);
}

/** Una raya gruesa con contorno de tinta. */
function strand(g: G, points: Phaser.Math.Vector2[], fill: number, width: number) {
  g.lineStyle(width + INK, COLORS.ink).strokePoints(points);
  g.lineStyle(width, fill).strokePoints(points);
}

const wave = (x: number, y: number, length: number, amplitude: number, phase: number) =>
  Array.from({ length: 13 }, (_, i) =>
    vector(x + (i / 12) * length, y + Math.sin(i * 1.3 + phase) * amplitude),
  );

/** El narutomaki: rodaja dentada con su remolino. */
function naruto(g: G, x: number, y: number, radius: number, squash = 1) {
  const edge = Array.from({ length: 24 }, (_, i) => {
    const angle = (i / 24) * Math.PI * 2;
    const r = radius * (i % 2 ? 0.86 : 1.04);
    return vector(x + Math.cos(angle) * r, y + Math.sin(angle) * r * squash);
  });
  shape(g, edge, WHITE);
  const spiral = Array.from({ length: 30 }, (_, i) => {
    const angle = i * 0.42;
    const r = (i / 29) * radius * 0.66;
    return vector(x + Math.cos(angle) * r, y + Math.sin(angle) * r * squash);
  });
  g.lineStyle(radius * 0.16, PINK).strokePoints(spiral);
}

/** Una loncha de cerdo enrollado. */
function porkSlice(g: G, x: number, y: number, width: number, height: number) {
  oval(g, x, y, width, height, 0xa4532f);
  g.fillStyle(0xe7a58a).fillEllipse(x, y, width * 0.82, height * 0.8);
  g.lineStyle(4, 0xfbe0c8);
  g.strokeEllipse(x - width * 0.04, y, width * 0.46, height * 0.42);
  g.strokeEllipse(x + width * 0.08, y - height * 0.05, width * 0.18, height * 0.16);
}

/** Medio huevo, con la yema a la vista. */
function halfEgg(g: G, x: number, y: number, width: number) {
  oval(g, x, y, width, width * 0.7, WHITE);
  g.fillStyle(0xf09a1e).fillEllipse(x, y + 2, width * 0.52, width * 0.38);
  g.fillStyle(0xffd060).fillEllipse(x - width * 0.08, y - 2, width * 0.18, width * 0.12);
}

/** El ingrediente suelto, centrado en el origen y de unos 72×56. */
export function drawIngredient(g: G, ingredient: Ingredient): void {
  switch (ingredient) {
    case 'broth': {
      oval(g, -32, -2, 14, 10, 0x8d9aa0);
      oval(g, 32, -2, 14, 10, 0x8d9aa0);
      shape(g, [vector(-28, -8), vector(28, -8), vector(22, 26), vector(-22, 26)], 0x7c8a92);
      oval(g, 0, -8, 56, 18, BROTH.fill);
      g.fillStyle(BROTH.shine).fillEllipse(-9, -10, 22, 6);
      for (const x of [-12, 10]) strand(g, [vector(x, -20), vector(x + 4, -26)], WHITE, 3);
      return;
    }
    case 'noodles': {
      for (let i = 0; i < 5; i++) strand(g, wave(-34, -18 + i * 9, 68, 4, i), NOODLE, 5);
      shape(g, [vector(-8, -26), vector(8, -26), vector(8, 26), vector(-8, 26)], COLORS.button);
      return;
    }
    case 'egg': {
      const egg = Array.from({ length: 24 }, (_, i) => {
        const angle = (i / 24) * Math.PI * 2;
        const narrow = 1 - Math.max(0, -Math.sin(angle)) * 0.2;
        return vector(Math.cos(angle) * 22 * narrow, Math.sin(angle) * 28);
      });
      shape(g, egg, 0xf1d3a8);
      g.fillStyle(WHITE).fillEllipse(-8, -10, 9, 15);
      return;
    }
    case 'nori': {
      shape(g, [vector(-25, -28), vector(29, -24), vector(25, 28), vector(-29, 24)], NORI.fill);
      g.fillStyle(NORI.shine);
      for (let i = 0; i < 12; i++) g.fillCircle(-17 + (i % 4) * 11 + (i % 3) * 2, -15 + i * 2.8, 3);
      return;
    }
    case 'naruto':
      naruto(g, 0, 0, 28);
      return;
    case 'scallion': {
      for (const [x, y] of [
        [34, -24],
        [38, -6],
        [20, -30],
      ])
        strand(g, [vector(-6, 6), vector(x!, y!)], 0x6fae3c, 9);
      strand(g, [vector(-32, 24), vector(-6, 6)], WHITE, 14);
      for (const x of [-32, -26]) strand(g, [vector(x, 28), vector(x - 6, 32)], 0xd9c49a, 3);
      return;
    }
    case 'pork':
      porkSlice(g, 0, 0, 72, 54);
      return;
  }
}

/** Cómo se ve cada ingrediente ya dentro del cuenco, en píxeles de la mesa. */
export function drawInBowl(g: G, ingredient: Ingredient): void {
  const { x, y } = BOWL;
  switch (ingredient) {
    case 'broth':
      g.fillStyle(BROTH.fill).fillEllipse(x, y + 4, 244, 80);
      g.fillStyle(BROTH.shine).fillEllipse(x - 56, y + 14, 70, 18);
      for (const [dx, dy] of [
        [62, 22],
        [84, 8],
        [-20, 32],
        [20, -24],
      ])
        g.fillCircle(x + dx!, y + dy!, 5);
      return;
    case 'noodles':
      for (let i = 0; i < 6; i++)
        strand(g, wave(x - 92 + (i % 2) * 14, y - 12 + i * 8, 164, 6, i * 2), NOODLE, 5);
      return;
    case 'egg':
      halfEgg(g, x - 62, y - 2, 62);
      halfEgg(g, x - 26, y + 22, 58);
      return;
    case 'nori':
      for (const [dx, lean] of [
        [34, 4],
        [78, 16],
      ]) {
        const left = x + dx!;
        shape(
          g,
          [
            vector(left + lean!, y - 84),
            vector(left + 42 + lean!, y - 76),
            vector(left + 36, y - 6),
            vector(left - 6, y - 14),
          ],
          NORI.fill,
        );
        g.fillStyle(NORI.shine);
        for (let i = 0; i < 6; i++) g.fillCircle(left + 6 + (i % 3) * 12, y - 66 + i * 9, 3);
      }
      return;
    case 'naruto':
      naruto(g, x + 10, y - 22, 30, 0.74);
      return;
    case 'scallion':
      for (let i = 0; i < 16; i++) {
        const px = x - 30 + ((i * 37) % 108);
        const py = y + 4 + ((i * 23) % 36);
        oval(g, px, py, 14, 9, i % 3 ? 0x6fae3c : 0xbfe08a);
        g.fillStyle(NORI.fill).fillEllipse(px, py, 5, 3);
      }
      return;
    case 'pork':
      porkSlice(g, x + 66, y + 4, 84, 48);
      porkSlice(g, x + 52, y + 26, 80, 44);
      return;
  }
}

const rim = (from: number, to: number, scaleY = 1) =>
  Array.from({ length: 25 }, (_, i) => {
    const angle = from + ((to - from) * i) / 24;
    return vector(BOWL.x + Math.cos(angle) * BOWL.rx, BOWL.y + Math.sin(angle) * BOWL.ry * scaleY);
  });

/** El interior del cuenco, vacío: va detrás de la comida. */
export function drawBowlBack(g: G): void {
  g.fillStyle(COLORS.ink).fillEllipse(BOWL.x, BOWL.bottom + 6, 190, 26);
  oval(g, BOWL.x, BOWL.y, BOWL.rx * 2, BOWL.ry * 2, 0xd9c7a8);
  g.fillStyle(0xb9a383).fillEllipse(BOWL.x, BOWL.y + 8, BOWL.rx * 1.7, BOWL.ry * 1.5);
}

/** La panza y el borde de delante: tapan lo que sobresale por abajo. */
export function drawBowlFront(g: G): void {
  const { x, y, rx, ry, bottom } = BOWL;
  const lip = rim(0, Math.PI, 0.96);
  const depth = bottom - y;
  const belly = Array.from({ length: 25 }, (_, i) => {
    const angle = Math.PI - (i / 24) * Math.PI;
    const side = Math.cos(angle);
    // Ancha arriba y redonda abajo.
    return vector(x + Math.sign(side) * Math.abs(side) ** 0.7 * rx, y + Math.sin(angle) * depth);
  });
  shape(g, [...lip, ...belly.reverse()], COLORS.button);
  // La greca y el brillo.
  const band = Array.from({ length: 27 }, (_, i) => {
    const t = i / 26;
    const px = x - rx * 0.86 + t * rx * 1.72;
    const curve = y + Math.sqrt(Math.max(0, 1 - ((px - x) / rx) ** 2)) * ry;
    return vector(px, curve + 18 + (i % 4 < 2 ? 0 : 14));
  });
  g.lineStyle(5, COLORS.flour).strokePoints(band);
  g.fillStyle(0xd4705a).fillEllipse(x - rx * 0.66, y + 76, 18, 36);
  g.lineStyle(11, COLORS.ink).strokePoints(rim(0, Math.PI));
  g.lineStyle(5, COLORS.flour).strokePoints(rim(0, Math.PI));
}

/** Los dos botones de las preguntas, en pequeño: el grande y verde, y el gris. Para el intermedio. */
export function drawAnswers(
  scene: Phaser.Scene,
  into: Phaser.GameObjects.Container,
  yes: string,
  no: string,
): void {
  const g = scene.add.graphics();
  drawBox(g, { x: -52, y: -44, width: 104, height: 50 }, COLORS.good, 12);
  drawBox(g, { x: -30, y: 16, width: 60, height: 30 }, GREY, 8);
  into.add([g, inkText(scene, 0, -19, no, 28), inkText(scene, 0, 31, yes, 16)]);
}
