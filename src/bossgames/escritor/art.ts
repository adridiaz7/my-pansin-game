/**
 * Los dibujos de «Tacha la frase»: la bellota, el piano, el yunque, la tinta, el ladrón y la pluma son imágenes
 * (`tools/objetos/jefe_escritor_*`). Lo que no tiene dibujo propio cae como un manchurrón de tinta, o huye como un
 * mapache: así se pueden añadir frases en `es.ts` sin dibujar nada.
 */
import * as Phaser from 'phaser';
import acorn1Url from '../../../assets/sprites/jefe_escritor_bellota_1.webp';
import acorn2Url from '../../../assets/sprites/jefe_escritor_bellota_2.webp';
import acorn3Url from '../../../assets/sprites/jefe_escritor_bellota_3.webp';
import acorn4Url from '../../../assets/sprites/jefe_escritor_bellota_4.webp';
import acorn5Url from '../../../assets/sprites/jefe_escritor_bellota_5.webp';
import acorn6Url from '../../../assets/sprites/jefe_escritor_bellota_6.webp';
import acorn7Url from '../../../assets/sprites/jefe_escritor_bellota_7.webp';
import blotUrl from '../../../assets/sprites/jefe_escritor_tinta.webp';
import thiefUrl from '../../../assets/sprites/jefe_escritor_ladron.webp';
import pianoUrl from '../../../assets/sprites/jefe_escritor_piano.webp';
import quillUrl from '../../../assets/sprites/jefe_escritor_pluma.webp';
import anvilUrl from '../../../assets/sprites/jefe_escritor_yunque.webp';
import cowUrl from '../../../assets/sprites/jefe_escritor_vaca.webp';
import boltUrl from '../../../assets/sprites/jefe_escritor_rayo.webp';
import volcanoUrl from '../../../assets/sprites/jefe_escritor_volcan.webp';
import waveUrl from '../../../assets/sprites/jefe_escritor_ola.webp';
import sofaUrl from '../../../assets/sprites/jefe_escritor_sofa.webp';
import cheeseUrl from '../../../assets/sprites/jefe_escritor_queso.webp';
import moonUrl from '../../../assets/sprites/jefe_escritor_luna.webp';
import wardrobeUrl from '../../../assets/sprites/jefe_escritor_armario.webp';
import trainUrl from '../../../assets/sprites/jefe_escritor_tren.webp';
import ministerUrl from '../../../assets/sprites/jefe_escritor_ministro.webp';
import inLawUrl from '../../../assets/sprites/jefe_escritor_cunado.webp';
import octopusUrl from '../../../assets/sprites/jefe_escritor_pulpo.webp';
import grannyUrl from '../../../assets/sprites/jefe_escritor_abuela.webp';
import squirrelUrl from '../../../assets/sprites/jefe_escritor_ardilla.webp';
import criticUrl from '../../../assets/sprites/jefe_escritor_critico.webp';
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
/** Lo que cae y quién roba, por la palabra peligrosa de su frase. */
const THINGS: Readonly<Record<string, string>> = {
  piano: pianoUrl,
  yunque: anvilUrl,
  vaca: cowUrl,
  rayo: boltUrl,
  volcán: volcanoUrl,
  ola: waveUrl,
  sofá: sofaUrl,
  queso: cheeseUrl,
  luna: moonUrl,
  armario: wardrobeUrl,
  tren: trainUrl,
};
const THIEVES: Readonly<Record<string, string>> = {
  mapache: thiefUrl,
  ministro: ministerUrl,
  cuñado: inLawUrl,
  pulpo: octopusUrl,
  abuela: grannyUrl,
  ardilla: squirrelUrl,
  crítico: criticUrl,
};
/** Lo que cae cuando la palabra no tiene dibujo propio. */
const BLOT = 'tinta';
const keyOf = (name: string | number) => `escritor-${name}`;

export function preloadArt(scene: Phaser.Scene): void {
  LAYERS.forEach(({ url }, i) => scene.load.image(keyOf(i), url));
  for (const [name, url] of Object.entries({ ...THINGS, ...THIEVES })) {
    scene.load.image(keyOf(name), url);
  }
  scene.load.image(keyOf(BLOT), blotUrl);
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
  /** Qué cae; si no tiene dibujo, la tinta. Devuelve a qué altura va su cartel. */
  show(word: string): number;
}

export function addThing(scene: Phaser.Scene): Thing {
  const images = Object.keys(THINGS).map((word) => ({
    word,
    image: scene.add.image(0, 0, keyOf(word)).setScale(1 / RENDER_SCALE),
  }));
  const blot = scene.add.image(0, 0, keyOf(BLOT)).setScale(1 / RENDER_SCALE);
  return {
    root: scene.add.container(0, 0, [blot, ...images.map(({ image }) => image)]),
    show(word) {
      for (const { word: own, image } of images) image.setVisible(own === word);
      blot.setVisible(!(word in THINGS));
      if (!(word in THINGS)) return 2;
      if (word === 'piano') return -30;
      // Bajo el dibujo, para que se le vea la cara.
      const { displayHeight } = images.find(({ word: own }) => own === word)!.image;
      return word === 'yunque' ? 2 : displayHeight / 2 + 6;
    },
  };
}

export interface Thief {
  readonly image: Phaser.GameObjects.Image;
  /** Quién roba; sin dibujo propio, el mapache. */
  show(word: string): void;
}

/** Todos corren hacia la izquierda y con antifaz. */
export function addThief(scene: Phaser.Scene): Thief {
  const image = scene.add.image(0, 0, keyOf('mapache')).setScale(1 / RENDER_SCALE);
  return {
    image,
    show: (word) => void image.setTexture(keyOf(word in THIEVES ? word : 'mapache')),
  };
}

/** La pluma, con la punta en el origen. */
export const addQuill = (scene: Phaser.Scene) =>
  scene.add
    .image(0, 0, keyOf('pluma'))
    .setOrigin(0.07, 0.96)
    .setScale(1 / RENDER_SCALE);
