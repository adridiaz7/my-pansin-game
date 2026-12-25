/** Los dibujos de «Pollo a la fuga», todos por código: el muslo, la sartén, el cubo y el pollo entero. */
import type * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { BUCKET, PAN } from './layout';

type G = Phaser.GameObjects.Graphics;

const INK = 4;
export const CRUST = 0xc9772a;
export const CRUST_SHINE = 0xeaa548;
const CRUST_DARK = 0x9a5520;
const BONE = 0xf4ead8;
const STRIPE = 0xc23a2c;
const PAN_METAL = 0x4a4440;
const LEG = 0xf0b83c;

/** Un muslo frito, centrado en (0, 0): la carne arriba a la izquierda y el hueso abajo. */
export function drawDrumstick(g: G, x = 0, y = 0, size = 1): void {
  const s = (value: number) => value * size;
  g.lineStyle(s(14), COLORS.ink).lineBetween(x + s(6), y + s(6), x + s(20), y + s(20));
  g.fillStyle(COLORS.ink)
    .fillCircle(x + s(24), y + s(18), s(8))
    .fillCircle(x + s(18), y + s(24), s(8));
  g.lineStyle(s(7), BONE).lineBetween(x + s(6), y + s(6), x + s(20), y + s(20));
  g.fillStyle(BONE)
    .fillCircle(x + s(24), y + s(18), s(5))
    .fillCircle(x + s(18), y + s(24), s(5));
  g.fillStyle(COLORS.ink).fillCircle(x - s(4), y - s(4), s(19));
  g.fillStyle(CRUST).fillCircle(x - s(4), y - s(4), s(15));
  g.fillStyle(CRUST_SHINE).fillCircle(x - s(8), y - s(9), s(6));
  g.fillStyle(CRUST_DARK)
    .fillCircle(x + s(2), y - s(1), s(3))
    .fillCircle(x - s(8), y + s(3), s(2.5));
}

/** El fogón y la sartén con aceite. */
export function drawPan(g: G): void {
  const { x, y } = PAN;
  g.fillStyle(COLORS.ink).fillRoundedRect(x - 52, y + 24, 104, 72, 10);
  g.fillStyle(0x8a8078).fillRoundedRect(x - 48, y + 28, 96, 64, 8);
  g.fillStyle(COLORS.ink);
  for (const knob of [-24, 24]) g.fillCircle(x + knob, y + 68, 9);
  // Las llamas.
  for (const flame of [-30, -10, 10, 30]) {
    g.fillStyle(0xe0c060).fillTriangle(
      x + flame - 9,
      y + 28,
      x + flame + 9,
      y + 28,
      x + flame,
      y + 8,
    );
  }
  // El mango sale hacia la izquierda.
  g.fillStyle(COLORS.ink).fillRoundedRect(x - 80, y + 2, 34, 14, 7);
  g.fillStyle(COLORS.ink).fillRoundedRect(x - 54, y - 2, 108, 28, { tl: 6, tr: 6, bl: 18, br: 18 });
  g.fillStyle(PAN_METAL).fillRoundedRect(x - 50, y + 2, 100, 20, { tl: 4, tr: 4, bl: 14, br: 14 });
  g.fillStyle(COLORS.ink).fillEllipse(x, y - 2, 110, 20);
  g.fillStyle(0xd9a032).fillEllipse(x, y - 2, 96, 12);
}

const slice = (top: number, bottom: number, from: number, to: number) => {
  // Una franja del cubo: de `from` a `to` como fracción del ancho.
  const at = (half: number, f: number) => -half + 2 * half * f;
  return [
    { x: at(top, from), y: 0 },
    { x: at(top, to), y: 0 },
    { x: at(bottom, to), y: BUCKET.height },
    { x: at(bottom, from), y: BUCKET.height },
  ] as Phaser.Math.Vector2[];
};

/** La ventana del cubo, por donde se ve subir el pollo. */
export const WINDOW = { x: -34, y: 16, width: 68, height: 72 };

/** El cuerpo del cubo, con el centro de la boca en (0, 0). La ventana la rellena la vista. */
export function drawBucket(g: G): void {
  const { topHalf, bottomHalf, height } = BUCKET;
  g.fillStyle(BONE).fillPoints(slice(topHalf, bottomHalf, 0, 1), true);
  g.fillStyle(STRIPE);
  for (const from of [0, 0.4, 0.8])
    g.fillPoints(slice(topHalf, bottomHalf, from, from + 0.2), true);
  g.lineStyle(INK, COLORS.ink).strokePoints(slice(topHalf, bottomHalf, 0, 1), true, true);
  g.fillStyle(COLORS.ink).fillRoundedRect(-topHalf - 6, -8, topHalf * 2 + 12, 17, 8);
  g.fillStyle(BONE).fillRoundedRect(-topHalf - 2, -4, topHalf * 2 + 4, 9, 4);
  g.fillStyle(COLORS.ink).fillRect(-bottomHalf, height - 4, bottomHalf * 2, 7);
}

export type Mood = 'run' | 'squirm' | 'pinned';

/** El pollo entero, con los pies en (0, 46). `step`: por dónde va la zancada. */
export function drawRunner(g: G, step: number, mood: Mood): void {
  g.clear();
  const swing = Math.sin(step) * 16;
  // Las patas, con rodilla y tres dedos.
  for (const [hip, move] of [
    [-16, swing],
    [16, -swing],
  ] as const) {
    const foot = { x: hip + move, y: 46 - Math.max(0, move) / 3 };
    const knee = { x: hip + move / 2 - 6, y: 32 };
    for (const [width, color] of [
      [10, COLORS.ink],
      [5, LEG],
    ] as const) {
      g.lineStyle(width, color);
      g.lineBetween(hip, 18, knee.x, knee.y);
      g.lineBetween(knee.x, knee.y, foot.x, foot.y);
      g.lineBetween(foot.x, foot.y, foot.x + 14, foot.y + 2);
      g.lineBetween(foot.x, foot.y, foot.x + 9, foot.y - 6);
    }
  }
  // Las alas: puños en alto si está ofendido, en jarras si se burla.
  const flap = mood === 'run' ? Math.cos(step) * 10 : -14;
  for (const side of [-1, 1]) {
    const wing = { x: side * 52, y: 2 + side * flap };
    g.lineStyle(17, COLORS.ink).lineBetween(side * 34, 0, wing.x, wing.y);
    g.lineStyle(10, CRUST_DARK).lineBetween(side * 34, 0, wing.x, wing.y);
    g.fillStyle(COLORS.ink).fillCircle(wing.x, wing.y, 10);
    g.fillStyle(CRUST).fillCircle(wing.x, wing.y, 6);
  }
  g.fillStyle(COLORS.ink).fillEllipse(0, -4, 92, 72);
  g.fillStyle(CRUST).fillEllipse(0, -4, 84, 64);
  g.fillStyle(CRUST_SHINE).fillEllipse(-18, -22, 30, 14);
  g.fillStyle(CRUST_DARK);
  for (const [x, y] of [
    [28, -16],
    [-30, 6],
    [22, 16],
    [-12, 20],
    [4, -30],
  ] as const)
    g.fillCircle(x, y, 4);
  // La cara: cejas de enfado y boca torcida.
  const shut = mood === 'squirm';
  for (const side of [-1, 1]) {
    const x = 6 + side * 14;
    if (shut) g.lineStyle(4, COLORS.ink).lineBetween(x - 7, -9, x + 7, -9);
    else {
      g.fillStyle(COLORS.ink).fillCircle(x, -9, 10);
      g.fillStyle(BONE).fillCircle(x, -9, 7);
      g.fillStyle(COLORS.ink).fillCircle(x + 2, -8, 3.5);
    }
    g.lineStyle(5, COLORS.ink).lineBetween(x - side * 9, -17, x + side * 10, -26);
  }
  g.lineStyle(4, COLORS.ink);
  g.lineBetween(-4, 12, 6, 7).lineBetween(6, 7, 16, 12);
  // La pajarita: es un pollo con clase.
  g.fillStyle(COLORS.ink).fillTriangle(6, 23, -12, 15, -12, 33).fillTriangle(6, 23, 24, 15, 24, 33);
  g.fillStyle(STRIPE)
    .fillTriangle(5, 23, -9, 19, -9, 29)
    .fillTriangle(7, 23, 21, 19, 21, 29)
    .fillCircle(6, 23, 4);
}
