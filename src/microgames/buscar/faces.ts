import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { C, type G } from './items';
import { SOUGHT, type Sought } from './logic';

/** Quién ha perdido el objeto, centrado en su cabeza: buscándolo, con él puesto y el remedio que se apaña. */

export type Mood = 'seeking' | 'happy' | 'failed';

const INK = 4;
const F = {
  skin: 0xeab896,
  tan: 0xc98a5e,
  hair: 0xd8d4d0,
  shawl: 0x6d4a86,
  habit: 0x3a3440,
  sausage: 0xc0503a,
  stubble: 0x5a4234,
};

function blob(g: G, x: number, y: number, w: number, h: number, color: number): void {
  g.fillStyle(color).fillEllipse(x, y, w, h);
  g.lineStyle(INK, COLORS.ink).strokeEllipse(x, y, w, h);
}

/** Los hombros llegan hasta abajo de la zona. */
function shoulders(g: G, color: number): void {
  const corners = { tl: 44, tr: 44, bl: 8, br: 8 };
  g.fillStyle(color).fillRoundedRect(-78, 50, 156, 72, corners);
  g.lineStyle(INK, COLORS.ink).strokeRoundedRect(-78, 50, 156, 72, corners);
}

function eyes(g: G, mood: Mood): void {
  for (const d of [-1, 1]) {
    if (mood === 'seeking') {
      g.lineStyle(5, COLORS.ink);
      g.lineBetween(d * 38, -12, d * 14, -6).lineBetween(d * 38, 0, d * 14, -6);
    } else if (mood === 'happy') {
      g.lineStyle(5, COLORS.ink).beginPath();
      g.arc(d * 25, -3, 11, Math.PI, 0).strokePath();
    } else {
      blob(g, d * 25, -8, 26, 26, C.white);
      g.fillStyle(COLORS.ink).fillCircle(d * 25, -6, 5);
    }
  }
}

function wavyMouth(g: G): void {
  g.lineStyle(5, COLORS.ink);
  g.lineBetween(-20, 34, -7, 28).lineBetween(-7, 28, 7, 36).lineBetween(7, 36, 20, 30);
}

/** Lo que la abuela se pone al acabar son imágenes (art.ts), que van encima de este dibujo. */
function granny(g: G, mood: Mood, sought: Sought): void {
  shoulders(g, F.shawl);
  blob(g, 0, -60, 56, 44, F.hair);
  blob(g, 0, 0, 112, 116, F.skin);
  blob(g, -38, -40, 52, 34, F.hair);
  blob(g, 38, -40, 52, 34, F.hair);
  blob(g, 0, -48, 56, 30, F.hair);
  if (sought === 'teeth') {
    eyes(g, mood);
    if (mood === 'seeking') {
      // Sin dientes, la boca se le mete para dentro.
      blob(g, 0, 35, 22, 16, COLORS.ink);
      g.lineStyle(3, COLORS.ink);
      for (const d of [-1, 1]) {
        g.lineBetween(d * 17, 28, d * 26, 24).lineBetween(d * 18, 37, d * 28, 38);
      }
    }
  } else if (mood === 'seeking') {
    eyes(g, mood);
    wavyMouth(g);
  } else if (mood === 'happy') {
    blob(g, 0, 38, 44, 26, COLORS.ink);
  } else {
    g.lineStyle(5, COLORS.ink).lineBetween(-16, 36, 16, 36);
  }
  blob(g, 0, 15, 28, 24, F.skin);
}

function nun(g: G, mood: Mood): void {
  blob(g, 0, -4, 146, 152, F.habit);
  shoulders(g, F.habit);
  blob(g, 0, 2, 120, 122, C.white);
  blob(g, 0, 6, 96, 100, F.skin);
  eyes(g, mood);
  if (mood === 'happy') blob(g, 0, 36, 40, 22, COLORS.ink);
  else wavyMouth(g);
  blob(g, 0, 14, 20, 18, F.skin);
  if (mood === 'seeking') return;
  // Al cuello: el rosario, o una ristra de salchichas.
  const count = mood === 'happy' ? 11 : 5;
  for (let i = 0; i < count; i++) {
    const angle = Math.PI * (0.12 + (0.76 * i) / (count - 1));
    const x = Math.cos(angle) * 52;
    const y = 48 + Math.sin(angle) * 20;
    if (mood === 'happy') blob(g, x, y, 11, 11, 0x8a3b2a);
    else blob(g, x, y, 32, 17, F.sausage);
  }
  if (mood === 'happy') {
    g.fillStyle(COLORS.ink).fillRect(-6, 60, 12, 30).fillRect(-13, 66, 26, 12);
    g.fillStyle(C.gold).fillRect(-3, 63, 6, 24).fillRect(-10, 69, 20, 6);
  }
}

function wrestler(g: G, mood: Mood): void {
  shoulders(g, F.tan);
  blob(g, 0, 0, 118, 120, F.tan);
  if (mood === 'happy') {
    // La misma máscara del bocadillo, por toda la cabeza.
    blob(g, 0, 0, 122, 124, 0x2f6fc0);
    for (const d of [-1, 1]) {
      blob(g, d * 26, -8, 46, 40, C.gold);
      blob(g, d * 26, -8, 30, 24, C.white);
      g.fillStyle(COLORS.ink).fillCircle(d * 24, -7, 6);
    }
    blob(g, 0, 34, 54, 28, C.gold);
    blob(g, 0, 34, 38, 16, COLORS.ink);
    return;
  }
  // Sin máscara se tapa la cara de vergüenza; al fallar, se apaña con un calzoncillo.
  g.fillStyle(F.stubble, 0.35).fillEllipse(0, 34, 84, 42);
  blob(g, 0, 14, 26, 24, F.tan);
  wavyMouth(g);
  if (mood === 'seeking') {
    eyes(g, mood);
    for (const d of [-1, 1]) {
      for (let i = 0; i < 3; i++) blob(g, d * (40 - i * 13), 4 - i * 3, 17, 46, F.tan);
      blob(g, d * 44, 34, 40, 44, F.tan);
    }
    return;
  }
  const pants = [
    [-66, -30],
    [-44, -62],
    [44, -62],
    [66, -30],
    [56, 6],
    [14, 12],
    [0, 0],
    [-14, 12],
    [-56, 6],
  ].map(([x, y]) => new Phaser.Math.Vector2(x, y));
  g.fillStyle(C.white).fillPoints(pants, true);
  g.lineStyle(INK, COLORS.ink).strokePoints(pants, true, true);
  for (const [x, y] of [
    [-40, -44],
    [0, -48],
    [40, -44],
  ] as const) {
    g.fillStyle(C.red)
      .fillCircle(x - 5, y, 6)
      .fillCircle(x + 5, y, 6);
    g.fillTriangle(x - 11, y + 3, x + 11, y + 3, x, y + 14);
  }
  eyes(g, mood);
}

export function drawFace(g: G, sought: Sought, mood: Mood): void {
  const { owner } = SOUGHT[sought];
  if (owner === 'granny') granny(g, mood, sought);
  else if (owner === 'nun') nun(g, mood);
  else wrestler(g, mood);
}
