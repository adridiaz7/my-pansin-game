import type * as Phaser from 'phaser';
import { INFINITE } from '../../config';
import { bake, INK, type C } from './art';

/** Monigotes del váter, del zurullo y del trozo de sello. Provisionales, como los de `art.ts`. */

/** El dibujo trae aire alrededor, para las gotas y el desborde. */
export const TOILET = { width: 78, height: 84 };
export const toiletKey = (inside: number) => `infinito_vater_${inside}`;
export const TURD = { key: 'infinito_zurullo', width: 46, height: 38 };
export const PIECE = { key: 'infinito_trozo', width: 46, height: 38 };

const CHINA = '#f4efe2';
const CHINA_SHADE = '#cfc8b6';
export const BROWN = 0x7a4a26;
const TURD_COLOR = '#8a5228';
/** Altura y color del agua según los que haya dentro: los saltos tienen que verse de reojo. */
const WATER = [
  { y: 150, color: '#7fb4c8' },
  { y: 139, color: '#8b9a6a' },
  { y: 126, color: '#a08a3c' },
  { y: 108, color: '#84592f' },
  { y: 93, color: '#6b3f20' },
  { y: 84, color: '#6b3f20' },
];
const INSIDE = [
  { x: 100, y: 148 },
  { x: 70, y: 134 },
  { x: 130, y: 132 },
  { x: 100, y: 114 },
];
const BOWL_PATH = 'M38 92 H162 C158 130 134 160 122 166 H78 C66 160 42 130 38 92 Z';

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

function disc(c: C, x: number, y: number, rx: number, ry: number, fill: string, line = 0): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (line === 0) return;
  c.strokeStyle = INK;
  c.lineWidth = line;
  c.stroke();
}

function drawTurd(c: C, x: number, y: number, scale: number): void {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  const body =
    'M-22 12 C-28 -2 -16 -6 -14 -8 C-14 -18 0 -16 4 -28 C16 -22 14 -12 13 -8 C22 -6 28 2 22 12 Z';
  shape(c, body, TURD_COLOR, 4);
  shape(c, 'M-9 -13 Q-4 -17 1 -18', null, 4, '#b57a40');
  for (const side of [-1, 1]) {
    disc(c, side * 8, 1, 6, 6, '#fff6e6', 2.5);
    disc(c, side * 6.5, 2.5, 2.4, 2.4, INK);
    shape(c, `M${side * 15} -8 L${side * 3} -3`, null, 3.5);
  }
  c.restore();
}

function drawToilet(c: C, inside: number): void {
  c.scale(TOILET.width / 228, TOILET.height / 246);
  c.translate(14, 34);
  const mood = inside < 2 ? 0 : inside < 4 ? 1 : 2;
  const brim = inside >= 4;
  const drip = (x: number, long: number) =>
    shape(c, `M${x - 7} 86 V${86 + long} a7 7 0 0 0 14 0 V86 Z`, TURD_COLOR, 4);

  shape(c, 'M66 160 H134 L144 202 Q100 212 56 202 Z', CHINA_SHADE, 8);
  shape(c, 'M42 10 H158 V74 H42 Z', CHINA, 8);
  shape(c, 'M34 0 H166 V16 H34 Z', CHINA, 8);
  shape(c, 'M160 34 h20 v18', null, 14);
  shape(c, 'M160 34 h20 v18', null, 6, '#e0c060');
  for (const side of [-1, 1]) {
    const x = 100 + side * 24;
    disc(c, x, 40, mood === 2 ? 16 : 14, mood === 2 ? 18 : 14, '#ffffff', 5);
    disc(c, x, mood === 0 ? 40 : 45, mood === 2 ? 4 : 6, mood === 2 ? 4 : 6, INK);
    if (mood > 0) shape(c, `M${x + side * 15} 25 L${x - side * 9} 18`, null, 6);
  }
  shape(c, mood === 0 ? 'M88 60 Q100 69 112 60' : 'M86 66 q7 -9 14 0 t14 0', null, 5);
  if (mood > 0) shape(c, 'M55 20 q-10 16 0 20 q10 -4 0 -20', '#7c9cb0', 3);

  shape(c, 'M20 86 H180 C178 134 146 172 128 178 H72 C54 172 22 134 20 86 Z', CHINA, 8);
  shape(c, BOWL_PATH, '#3b4a55', 0);
  c.save();
  c.clip(new Path2D(BOWL_PATH));
  const { y, color } = WATER[inside]!;
  shape(c, `M-20 ${y} ${'q15 -7 30 0 '.repeat(8)} V210 H-20 Z`, color, 5);
  for (const spot of INSIDE.slice(0, inside)) drawTurd(c, spot.x, spot.y, 0.95);
  c.restore();
  shape(c, BOWL_PATH, null, 6);
  shape(c, 'M12 75 H188 V91 H12 Z', brim ? '#d8a24c' : CHINA, 8);
  if (brim) {
    drip(34, 30);
    drip(160, 18);
  }
  if (inside < INFINITE.clog.max) return;
  drip(62, 70);
  drip(100, 96);
  drip(134, 58);
  shape(c, 'M4 84 C10 40 50 66 62 50 C80 24 120 30 134 52 C156 62 190 48 196 84 Z', TURD_COLOR, 8);
  drawTurd(c, 100, 38, 1.2);
}

/** Un pedazo roto del sello de la dimensión: así «2/3» se entiende. */
function drawPiece(c: C): void {
  // Un cuarto de medalla: el canto redondo entero y los otros dos lados, partidos.
  const edge = 'M4 24 C6 11 18 3 33 3 L42 5 L36 13 L41 20 L31 23 L30 32 L21 28 L13 35 Z';
  shape(c, edge, '#e0b04a', 0);
  c.save();
  c.clip(new Path2D(edge));
  shape(c, 'M13 40 C11 22 22 12 46 11 V40 Z', '#8f6bb8', 3);
  shape(c, 'M20 29 C19 22 25 17 33 17', null, 3, '#c9a8ea');
  c.restore();
  shape(c, edge, null, 4);
}

export function bakeToiletArt(scene: Phaser.Scene): void {
  // Crece al caer alguien: con detalle de sobra para que no se emborrone.
  for (let inside = 0; inside <= INFINITE.clog.max; inside++) {
    bake(scene, toiletKey(inside), TOILET, 3, (c) => drawToilet(c, inside));
  }
  bake(scene, TURD.key, TURD, 3, (c) => drawTurd(c, 23, 25, 0.8));
  bake(scene, PIECE.key, PIECE, 3, drawPiece);
}
