/**
 * Los dibujos de «Tacha la frase»: la bellota, el piano, el yunque, el ladrón y la pluma son imágenes
 * (`tools/objetos/jefe_escritor_*`). Lo que cae sin dibujo propio es un manchurrón de tinta, por código.
 */
import * as Phaser from 'phaser';
import acorn1Url from '../../../assets/sprites/jefe_escritor_bellota_1.webp';
import acorn2Url from '../../../assets/sprites/jefe_escritor_bellota_2.webp';
import acorn3Url from '../../../assets/sprites/jefe_escritor_bellota_3.webp';
import acorn4Url from '../../../assets/sprites/jefe_escritor_bellota_4.webp';
import acorn5Url from '../../../assets/sprites/jefe_escritor_bellota_5.webp';
import acorn6Url from '../../../assets/sprites/jefe_escritor_bellota_6.webp';
import acorn7Url from '../../../assets/sprites/jefe_escritor_bellota_7.webp';
import thiefUrl from '../../../assets/sprites/jefe_escritor_ladron.webp';
import pianoUrl from '../../../assets/sprites/jefe_escritor_piano.webp';
import quillUrl from '../../../assets/sprites/jefe_escritor_pluma.webp';
import anvilUrl from '../../../assets/sprites/jefe_escritor_yunque.webp';
import { COLORS, RENDER_SCALE } from '../../config';
import { ACORN } from './layout';

/**
 * Las siete piezas, de abajo arriba, y a qué altura de la base queda el pie de cada una: la punta de
 * cáscara, los tres chocolates, la crema de caramelo, el borde y el sombrerete. Se meten unas en otras.
 */
const LAYERS = [
  { url: acorn1Url, up: 0 },
  { url: acorn2Url, up: 43 },
  { url: acorn3Url, up: 60 },
  { url: acorn4Url, up: 77 },
  { url: acorn5Url, up: 88 },
  { url: acorn6Url, up: 115 },
  { url: acorn7Url, up: 127 },
] as const;
/** La bellota va algo más pequeña que sus archivos, para caber entera bajo la hoja. */
const ACORN_SCALE = 0.76 / RENDER_SCALE;
const THINGS = { piano: pianoUrl, yunque: anvilUrl };
const keyOf = (name: string | number) => `escritor-${name}`;

export function preloadArt(scene: Phaser.Scene): void {
  LAYERS.forEach(({ url }, i) => scene.load.image(keyOf(i), url));
  for (const [name, url] of Object.entries(THINGS)) scene.load.image(keyOf(name), url);
  scene.load.image(keyOf('ladron'), thiefUrl);
  scene.load.image(keyOf('pluma'), quillUrl);
}

/** Dónde pisa cada pieza. */
export const LAYER_Y = LAYERS.map(({ up }) => ACORN.bottom - up);
export const ACORN_TOP = 300;

export interface Piece {
  full: Phaser.GameObjects.Container;
  ghost: Phaser.GameObjects.Container;
}

/** Una pieza y el hueco que la espera, con el pie en `LAYER_Y`. */
export function addPiece(scene: Phaser.Scene, index: number): Piece {
  const piece = () => scene.add.image(0, 0, keyOf(index)).setOrigin(0.5, 1).setScale(ACORN_SCALE);
  const at = (image: Phaser.GameObjects.Image) =>
    scene.add.container(ACORN.x, LAYER_Y[index]!, [image]);
  const ghost = piece().setTint(COLORS.ink).setTintMode(Phaser.TintModes.FILL).setAlpha(0.2);
  return { full: at(piece()), ghost: at(ghost) };
}

export interface Thing {
  readonly root: Phaser.GameObjects.Container;
  /** Qué cae: el piano, el yunque o, si no tiene dibujo, la tinta. */
  show(word: string): void;
}

export function addThing(scene: Phaser.Scene): Thing {
  const images = Object.keys(THINGS).map((word) => ({
    word,
    image: scene.add.image(0, 0, keyOf(word)).setScale(1 / RENDER_SCALE),
  }));
  const blot = scene.add.graphics();
  const shape = Array.from({ length: 22 }, (_, i) => {
    const angle = (i / 22) * Math.PI * 2;
    const radius = i % 2 ? 1 : 1.24;
    return new Phaser.Math.Vector2(Math.cos(angle) * 74 * radius, Math.sin(angle) * 46 * radius);
  });
  blot.fillStyle(0x4a3a6a).fillPoints(shape, true);
  blot.lineStyle(5, COLORS.ink).strokePoints(shape, true, true);
  return {
    root: scene.add.container(0, 0, [blot, ...images.map(({ image }) => image)]),
    show(word) {
      for (const { word: own, image } of images) image.setVisible(own === word);
      blot.setVisible(!(word in THINGS));
    },
  };
}

/** El ladrón: un mapache de tinta con antifaz. Quién es lo dice su cartel. */
export const addThief = (scene: Phaser.Scene) =>
  scene.add.image(0, 0, keyOf('ladron')).setScale(1 / RENDER_SCALE);

/** La pluma, con la punta en el origen. */
export const addQuill = (scene: Phaser.Scene) =>
  scene.add
    .image(0, 0, keyOf('pluma'))
    .setOrigin(0.07, 0.96)
    .setScale(1 / RENDER_SCALE);
