import type * as Phaser from 'phaser';
import artUrl from '../../../../assets/sprites/carta_arte.webp';
import bagUrl from '../../../../assets/sprites/carta_bolsa.webp';
import bucheUrl from '../../../../assets/sprites/carta_buche.webp';
import calcetinUrl from '../../../../assets/sprites/carta_calcetin.webp';
import estornudoUrl from '../../../../assets/sprites/carta_estornudo.webp';
import fontaneroUrl from '../../../../assets/sprites/carta_fontanero.webp';
import llevarUrl from '../../../../assets/sprites/carta_llevar.webp';
import manoUrl from '../../../../assets/sprites/carta_mano.webp';
import ojoUrl from '../../../../assets/sprites/carta_ojo.webp';
import freeUrl from '../../../../assets/sprites/carta_pegatina_gratis.webp';
import priceUrl from '../../../../assets/sprites/carta_pegatina_precio.webp';
import backUrl from '../../../../assets/sprites/carta_reverso.webp';
import salpicaduraUrl from '../../../../assets/sprites/carta_salpicadura.webp';
import { CARD_IDS, CARDS, type CardId, type CardPath } from '../../../core/infinite/cards';
import { bake, INK, type C } from '../art';
import { sourceOf } from '../sprites';
import { scatter, within } from './brush';

/**
 * Las cartas: una bolsa de bollería industrial con un tarot dentro. El dibujo de cada una y la bolsa son imágenes; el
 * tinte, el marco y el medallón se pintan aquí, una sola vez por tamaño. Los textos los pone `cardsView.ts`.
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
/** La bolsa, plateada: se tiñe del color de su camino. */
const BAG = 'carta_bolsa';
/** Dónde va el precio: la de oferta, para las gratis; el sello, para las que se compran. */
export const STICKER = { free: 'carta_pegatina_gratis', price: 'carta_pegatina_precio' };

/** El color de la bolsa dice el camino: la carta no lo escribe. */
export const PATH: Readonly<Record<CardPath, { bag: string }>> = {
  calma: { bag: '#3f9a9c' },
  dinero: { bag: '#d09a22' },
  chapuza: { bag: '#c04c36' },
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

/** Lo que sobresale la bolsa de su hueco: por los lados se estrecha en la cintura. */
const BLEED = { x: 10, y: 13 };
/** Dónde cae cada cosa, desde la esquina de la bolsa. */
export const FACE = { inset: 17, seal: 20, medal: { y: 77, radius: 48 }, name: 135, text: 152 };

export function loadCardArt(scene: Phaser.Scene): void {
  for (const id of CARD_IDS) scene.load.image(emblemKey(id), EMBLEMS[id]);
  scene.load.image(BACK, backUrl);
  scene.load.image(BAG, bagUrl);
  scene.load.image(STICKER.free, freeUrl);
  scene.load.image(STICKER.price, priceUrl);
}

/** Un dibujo centrado en (x, y), lo mayor posible dentro de un cuadrado de ese lado. */
function stamp(c: C, image: HTMLImageElement, x: number, y: number, side: number): void {
  const scale = side / Math.max(image.width, image.height);
  const [width, height] = [image.width * scale, image.height * scale];
  c.imageSmoothingQuality = 'high';
  c.drawImage(image, x - width / 2, y - height / 2, width, height);
}

/** La bolsa, teñida: cubre el dibujo entero, márgenes incluidos. */
function paintFoil(
  c: C,
  bag: HTMLImageElement,
  { width, height }: Size,
  strong: boolean,
  color: string,
) {
  const place = [-BLEED.x, -BLEED.y, width + BLEED.x * 2, height + BLEED.y * 2] as const;
  c.imageSmoothingQuality = 'high';
  c.drawImage(bag, ...place);
  let tint: string | CanvasGradient = color;
  if (strong) {
    tint = c.createLinearGradient(0, 0, width, height);
    for (const [at, gold] of [
      [0, '#c47a12'],
      [0.25, '#ffd558'],
      [0.5, '#cf8a1a'],
      [0.72, '#ffe27a'],
      [1, '#b86f10'],
    ] as const) {
      tint.addColorStop(at, gold);
    }
  }
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = tint;
  c.fillRect(...place);
  // El tinte también cae fuera de la bolsa: se recorta con ella misma. Y se le devuelve el brillo.
  c.globalCompositeOperation = 'destination-in';
  c.drawImage(bag, ...place);
  c.globalCompositeOperation = 'soft-light';
  c.globalAlpha = 0.4;
  c.drawImage(bag, ...place);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
}

/** La bolsa vacía, con su noche dentro: lo que comparten las dos caras. */
function paintBag(c: C, size: Size, id: CardId, foil: HTMLImageElement): void {
  const { width, height } = size;
  const { path, kind } = CARDS[id];
  const { bag } = PATH[path];
  paintFoil(c, foil, size, kind === 'strong', bag);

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
}

/** El brillo del plástico, por encima de la noche. */
function paintShine(c: C, size: Size): void {
  const { inset, seal } = FACE;
  within(c, () => {
    c.beginPath();
    c.rect(inset, seal, size.width - inset * 2, size.height - seal * 2);
    c.clip();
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
  width: width + BLEED.x * 2,
  height: height + BLEED.y * 2,
});

/** La cara de una carta, sin sus textos. */
export function cardFront(scene: Phaser.Scene, id: CardId, size: Size): string {
  const key = `carta_cara_${id}_${size.width}`;
  bake(scene, key, withBleed(size), 2, (c) => {
    c.translate(BLEED.x, BLEED.y);
    paintBag(c, size, id, sourceOf(scene, BAG));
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
    c.translate(BLEED.x, BLEED.y);
    paintBag(c, size, id, sourceOf(scene, BAG));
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
