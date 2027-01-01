import type * as Phaser from 'phaser';
import { INFINITE } from '../../config';
import { bake, INK, type C } from './art';
import { sourceOf, TOILET_MOODS, TURD_IMAGE } from './sprites';

/**
 * El váter: la imagen pintada, con un ventanal en la taza hecho por código para ver cómo se llena. Cada nivel se
 * prepara una sola vez.
 */

/** En píxeles del dibujo: la mitad de la taza y donde apoya. Alrededor hay aire para el desborde. */
const BOX = { width: 256, height: 336, middle: 122, floor: 330 };
const SCALE = 0.35;
export const TOILET = { width: BOX.width * SCALE, height: BOX.height * SCALE };
/** El punto que queda fijo al crecer: el pie. */
export const TOILET_FOOT = { x: BOX.middle / BOX.width, y: BOX.floor / BOX.height };
export const toiletKey = (inside: number) => `infinito_vater_${inside}`;
export const TURD = { key: TURD_IMAGE, width: 42, height: 42 };

export const BROWN = 0x7a4a26;
const SLUDGE = '#7a4a26';
/** El dibujo era demasiado alto: se achatan la cisterna y el pie, y se alarga la taza para que quepa el ventanal. */
const SQUASH = { tank: 0.64, foot: 0.32 };
const STRETCH = 2.15;
/** Cada imagen: su escala, el centro de la taza, el trozo que se alarga y el pie. */
const PICTURES = {
  smug: { scale: 1, middle: 104, cut: [283, 325], foot: 372 },
  worried: { scale: 1, middle: 103, cut: [284, 326], foot: 373 },
  panic: { scale: 0.931, middle: 110, cut: [322, 364], foot: 417 },
} as const;

/** Altura y color del agua en el ventanal: los saltos tienen que verse de reojo. */
const WATER = [
  { y: 68, color: '#7fb4c8' },
  { y: 54, color: '#8b9a6a' },
  { y: 38, color: '#a08a3c' },
  { y: 18, color: '#84592f' },
  { y: 4, color: SLUDGE },
  { y: -6, color: SLUDGE },
];
const INSIDE = [
  { x: -24, y: 52 },
  { x: 24, y: 52 },
  { x: 0, y: 24 },
];
const WINDOW = 'M-66 -4 Q0 20 66 -4 C64 34 58 62 46 76 Q0 90 -46 76 C-58 62 -64 34 -66 -4 Z';
/** La boca de la taza, respecto al borde de arriba del ventanal. */
const MOUTH = { y: -36, rx: 60, ry: 14 };

function shape(c: C, path: string, fill: string | null, line: number, stroke = INK): void {
  const drawn = new Path2D(path);
  if (fill) {
    c.fillStyle = fill;
    c.fill(drawn);
  }
  if (line === 0) return;
  c.strokeStyle = stroke;
  c.lineWidth = line;
  c.stroke(drawn);
}

function drawTurd(c: C, image: CanvasImageSource, x: number, y: number, size: number): void {
  c.drawImage(image, x - size / 2, y - size / 2, size, size);
}

function drawToilet(
  c: C,
  inside: number,
  mood: keyof typeof PICTURES,
  picture: HTMLImageElement,
  turd: CanvasImageSource,
): void {
  c.scale(SCALE, SCALE);
  const { scale, middle, cut, foot } = PICTURES[mood];
  const [from, to] = cut;
  const left = BOX.middle - middle * scale;
  const width = picture.width * scale;
  const base = BOX.floor - (foot - to) * scale * SQUASH.foot;
  const rim = base - (to - from) * scale * STRETCH;
  const slice = (top: number, height: number, y: number, tall: number) =>
    c.drawImage(picture, 0, top, picture.width, height, left, y, width, tall);
  const tank = from * scale * SQUASH.tank;
  slice(0, from, rim - tank, tank);
  slice(to, picture.height - to, base, (picture.height - to) * scale * SQUASH.foot);
  // Un píxel de más por arriba y por abajo: sin él se ve la junta.
  slice(from, to - from, rim - 1, base - rim + 2);

  c.translate(BOX.middle, rim + 6);
  const { y, color } = WATER[inside]!;
  shape(c, WINDOW, '#33414d', 15, '#dfe8ec');
  c.save();
  c.clip(new Path2D(WINDOW));
  const waves = (at: number) => `M-90 ${at} ${'q11 -6 22 0 '.repeat(9)} V100 H-90 Z`;
  shape(c, waves(y), color, 4);
  for (const spot of INSIDE.slice(0, inside)) drawTurd(c, turd, spot.x, spot.y, 56);
  // El brillo del cristal.
  shape(c, 'M-52 8 Q-50 34 -40 54', null, 5, 'rgba(255,255,255,.5)');
  c.restore();
  shape(c, WINDOW, null, 5);

  if (inside < INFINITE.clog.max - 1) return;
  // Ya asoma por arriba.
  c.beginPath();
  c.ellipse(0, MOUTH.y, MOUTH.rx - 3, MOUTH.ry - 3, 0, 0, Math.PI * 2);
  c.fillStyle = SLUDGE;
  c.fill();
  drawTurd(c, turd, 4, MOUTH.y - 14, 62);
  const drip = (x: number, top: number, long: number) =>
    shape(c, `M${x - 7} ${top} V${top + long} a7 7 0 0 0 14 0 V${top} Z`, SLUDGE, 4);
  drip(-44, MOUTH.y + 16, 24);
  if (inside < INFINITE.clog.max) return;
  drip(44, MOUTH.y + 14, 60);
  drip(-16, MOUTH.y + 22, 86);
  drip(20, MOUTH.y + 20, 44);
  shape(
    c,
    `M-88 ${MOUTH.y + 20} C-92 ${MOUTH.y - 22} -46 ${MOUTH.y - 14} -34 ${MOUTH.y - 34} C-16 ${MOUTH.y - 60} 24 ${MOUTH.y - 54} 36 ${MOUTH.y - 32} C58 ${MOUTH.y - 18} 92 ${MOUTH.y - 26} 88 ${MOUTH.y + 20} Q0 ${MOUTH.y + 48} -88 ${MOUTH.y + 20} Z`,
    SLUDGE,
    6,
  );
  drawTurd(c, turd, -36, MOUTH.y - 12, 56);
  drawTurd(c, turd, 38, MOUTH.y - 10, 54);
  drawTurd(c, turd, 0, MOUTH.y - 34, 72);
}

export function bakeToiletArt(scene: Phaser.Scene): void {
  const turd = sourceOf(scene, TURD_IMAGE);
  for (let inside = 0; inside <= INFINITE.clog.max; inside++) {
    const mood = inside < 2 ? 'smug' : inside < 4 ? 'worried' : 'panic';
    const picture = sourceOf(scene, TOILET_MOODS[mood]);
    // Crece al caer alguien: con detalle de sobra para que no se emborrone.
    bake(scene, toiletKey(inside), TOILET, 3, (c) => drawToilet(c, inside, mood, picture, turd));
  }
}
