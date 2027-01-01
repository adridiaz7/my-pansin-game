import type * as Phaser from 'phaser';
import artUrl from '../../../../assets/sprites/carta_arte.webp';
import bucheUrl from '../../../../assets/sprites/carta_buche.webp';
import calcetinUrl from '../../../../assets/sprites/carta_calcetin.webp';
import estornudoUrl from '../../../../assets/sprites/carta_estornudo.webp';
import fontaneroUrl from '../../../../assets/sprites/carta_fontanero.webp';
import llevarUrl from '../../../../assets/sprites/carta_llevar.webp';
import manoUrl from '../../../../assets/sprites/carta_mano.webp';
import ojoUrl from '../../../../assets/sprites/carta_ojo.webp';
import backUrl from '../../../../assets/sprites/carta_reverso.webp';
import salpicaduraUrl from '../../../../assets/sprites/carta_salpicadura.webp';
import { CARD_IDS, CARDS, type CardId, type CardPath } from '../../../core/infinite/cards';
import { bake, INK, type C } from '../art';
import { sourceOf } from '../sprites';
import { scatter, within } from './brush';

/**
 * Las cartas: una bolsa de bollería industrial con un tarot dentro. El dibujo de cada una es una imagen; la bolsa, el
 * marco y el medallón se pintan aquí, una sola vez por tamaño. Los textos los pone `cardsView.ts`.
 */

export interface Size {
  width: number;
  height: number;
}

const EMBLEMS: Readonly<Record<CardId, string>> = {
  mano: manoUrl,
  buche: bucheUrl,
  salpicadura: salpicaduraUrl,
  estornudo: estornudoUrl,
  ojo: ojoUrl,
  fontanero: fontaneroUrl,
  calcetin: calcetinUrl,
  arte: artUrl,
  llevar: llevarUrl,
};
const emblemKey = (id: CardId) => `carta_${id}`;
const BACK = 'carta_reverso';

/** El color de la bolsa dice el camino: la carta no lo escribe. */
export const PATH: Readonly<Record<CardPath, { bag: string; edge: string }>> = {
  calma: { bag: '#3f9a9c', edge: '#1f5b66' },
  dinero: { bag: '#d09a22', edge: '#7a5410' },
  chapuza: { bag: '#c04c36', edge: '#75261f' },
};
/** Lo que hay detrás de cada dibujo: lo que más lo separa de los demás. */
const FIELD: Readonly<Record<CardId, string>> = {
  mano: '#25506e',
  buche: '#e6c766',
  salpicadura: '#5fa8c9',
  estornudo: '#5b3a78',
  ojo: '#a5343c',
  fontanero: '#e9d9a8',
  calcetin: '#2c2f5e',
  arte: '#2f7a62',
  llevar: '#4a86a8',
};
const GOLD = '#f2cf6b';
const NIGHT = '#150f2c';
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
export const numeralOf = (id: CardId): string => NUMERALS[CARD_IDS.indexOf(id)]!;

/** Lo que sobresale el contorno de la bolsa. */
export const BLEED = 4;
/** Dónde cae cada cosa, desde la esquina de la bolsa. */
export const FACE = { inset: 8, seal: 19, medal: { y: 77, radius: 50 }, name: 137, text: 156 };
const TEETH = { count: 22, height: 6 };

export function loadCardArt(scene: Phaser.Scene): void {
  for (const id of CARD_IDS) scene.load.image(emblemKey(id), EMBLEMS[id]);
  scene.load.image(BACK, backUrl);
}

function bagPath({ width, height }: Size): Path2D {
  const path = new Path2D();
  const { count, height: tooth } = TEETH;
  for (let i = 0; i <= count; i++) path.lineTo((i * width) / count, i % 2 ? tooth : 0);
  for (let i = count; i >= 0; i--) path.lineTo((i * width) / count, height - (i % 2 ? tooth : 0));
  path.closePath();
  return path;
}

/** Un dibujo centrado en (x, y), lo mayor posible dentro de un cuadrado de ese lado. */
function stamp(c: C, image: HTMLImageElement, x: number, y: number, side: number): void {
  const scale = side / Math.max(image.width, image.height);
  const [width, height] = [image.width * scale, image.height * scale];
  c.imageSmoothingQuality = 'high';
  c.drawImage(image, x - width / 2, y - height / 2, width, height);
}

/** La bolsa vacía, con su noche dentro: lo que comparten las dos caras. */
function paintBag(c: C, size: Size, id: CardId): void {
  const { width, height } = size;
  const { path, kind } = CARDS[id];
  const { bag, edge } = PATH[path];
  const outline = bagPath(size);
  c.lineWidth = BLEED * 2;
  c.stroke(outline);
  c.save();
  c.clip(outline);

  const strong = kind === 'strong';
  const foil = c.createLinearGradient(0, 0, width, strong ? height * 0.5 : 0);
  const stops: [number, string][] = strong
    ? [
        [0, '#9a661a'],
        [0.22, '#f8e7a4'],
        [0.42, '#c98f2c'],
        [0.6, '#fff3c0'],
        [0.8, '#b97a1e'],
        [1, '#f4d98a'],
      ]
    : [
        [0, edge],
        [0.12, bag],
        [0.88, bag],
        [1, edge],
      ];
  for (const [at, color] of stops) foil.addColorStop(at, color);
  c.fillStyle = foil;
  c.fillRect(0, 0, width, height);
  // Las dos soldaduras.
  c.fillStyle = 'rgba(0,0,0,.2)';
  for (let x = 3; x < width; x += 5) {
    c.fillRect(x, 6, 1.5, 9);
    c.fillRect(x, height - 15, 1.5, 9);
  }

  const { inset, seal, medal } = FACE;
  const inner = { x: inset, y: seal, width: width - inset * 2, height: height - seal * 2 };
  const window = new Path2D();
  window.roundRect(inner.x, inner.y, inner.width, inner.height, 9);
  c.lineWidth = 7;
  c.stroke(window);
  c.fillStyle = NIGHT;
  c.fill(window);
  const glow = c.createRadialGradient(width / 2, medal.y, 10, width / 2, medal.y, height * 0.48);
  glow.addColorStop(0, bag);
  glow.addColorStop(1, `${bag}00`);
  c.fillStyle = glow;
  c.fill(window);
  c.fillStyle = '#fff';
  for (let i = 0; i < 14; i++) {
    const x = inner.x + 5 + scatter(i) * (inner.width - 10);
    c.fillRect(x, inner.y + 5 + scatter(i + 40) * (inner.height - 10), 1, 1);
  }
  c.lineWidth = 2.5;
  c.strokeStyle = GOLD;
  c.stroke(window);
  c.strokeStyle = INK;
  c.restore();
}

/** El brillo del plástico, por encima de todo. */
function paintShine(c: C, size: Size): void {
  within(c, () => {
    c.clip(bagPath(size));
    c.transform(1, 0, -0.22, 1, 0, 0);
    for (const [x, width, alpha] of [
      [0.3, 20, 0.16],
      [0.42, 6, 0.12],
      [0.98, 16, 0.13],
    ] as const) {
      c.fillStyle = `rgba(255,255,255,${alpha})`;
      c.fillRect(x * size.width, 0, width, size.height);
    }
  });
}

const disc = (c: C, x: number, y: number, radius: number, fill: string) => {
  c.beginPath();
  c.arc(x, y, radius, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
};

const withBleed = ({ width, height }: Size): Size => ({
  width: width + BLEED * 2,
  height: height + BLEED * 2,
});

/** La cara de una carta, sin sus textos. */
export function cardFront(scene: Phaser.Scene, id: CardId, size: Size): string {
  const key = `carta_cara_${id}_${size.width}`;
  bake(scene, key, withBleed(size), 2, (c) => {
    c.translate(BLEED, BLEED);
    paintBag(c, size, id);
    const { y, radius } = FACE.medal;
    const x = size.width / 2;
    disc(c, x, y, radius + 3, INK);
    disc(c, x, y, radius, GOLD);
    disc(c, x, y, radius - 3.5, FIELD[id]);
    // Asoma un poco del medallón, para que se vea grande.
    stamp(c, sourceOf(scene, emblemKey(id)), x, y, radius * 1.9);
    paintShine(c, size);
  });
  return key;
}

/** La bolsa cerrada: un sol de tarot con un cruasán que lo ve todo. */
export function cardBack(scene: Phaser.Scene, id: CardId, size: Size): string {
  const { path, kind } = CARDS[id];
  const key = `carta_dorso_${path}_${kind}_${size.width}`;
  bake(scene, key, withBleed(size), 2, (c) => {
    c.translate(BLEED, BLEED);
    paintBag(c, size, id);
    within(c, () => {
      c.translate(size.width / 2, size.height * 0.56);
      for (let i = 0; i < 16; i++) {
        c.rotate(Math.PI / 8);
        c.beginPath();
        c.moveTo(-6, -46);
        c.lineTo(0, i % 2 ? -62 : -74);
        c.lineTo(6, -46);
        c.fillStyle = GOLD;
        c.fill();
      }
      disc(c, 0, 0, 51, INK);
      disc(c, 0, 0, 48, GOLD);
      disc(c, 0, 0, 44, NIGHT);
      stamp(c, sourceOf(scene, BACK), 0, 0, 104);
    });
    paintShine(c, size);
  });
  return key;
}

/** El dibujo solo, para la carta en pequeño sobre el mostrador. */
export const CARD_ICON = 36;
export function cardIcon(scene: Phaser.Scene, id: CardId): string {
  const key = `carta_mini_${id}`;
  bake(scene, key, { width: CARD_ICON, height: CARD_ICON }, 2, (c) =>
    stamp(c, sourceOf(scene, emblemKey(id)), CARD_ICON / 2, CARD_ICON / 2, CARD_ICON),
  );
  return key;
}
export const fieldOf = (id: CardId): string => FIELD[id];
