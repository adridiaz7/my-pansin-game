import * as Phaser from 'phaser';
import type { Mood } from './faces';
import { ITEM, TIP, type ItemKind, type LostKind, type Sought } from './logic';
import glassesUrl from './assets/buscar_gafas.webp';
import chainlessUrl from './assets/buscar_gafas_sin_cadena.webp';
import gogglesUrl from './assets/buscar_buceo.webp';
import jokeUrl from './assets/buscar_broma.webp';
import monocleUrl from './assets/buscar_monoculo.webp';
import eggsUrl from './assets/buscar_huevos.webp';
import teethUrl from './assets/buscar_dentadura.webp';
import toothlessUrl from './assets/buscar_dentadura_sin_oro.webp';
import lipsUrl from './assets/buscar_labios.webp';
import harmonicaUrl from './assets/buscar_armonica.webp';
import fangsUrl from './assets/buscar_colmillos.webp';
import cornUrl from './assets/buscar_mazorca.webp';
import rosaryUrl from './assets/buscar_rosario.webp';
import crosslessUrl from './assets/buscar_rosario_sin_cruz.webp';
import pearlsUrl from './assets/buscar_perlas.webp';
import sausagesUrl from './assets/buscar_salchichas.webp';
import pretzelUrl from './assets/buscar_pretzel.webp';
import maskUrl from './assets/buscar_mascara.webp';
import swappedUrl from './assets/buscar_mascara_al_reves.webp';
import boxersUrl from './assets/buscar_calzoncillo.webp';
import sleepUrl from './assets/buscar_dormir.webp';
import blackUrl from './assets/buscar_antifaz.webp';
import duckUrl from './assets/buscar_pato.webp';
import catUrl from './assets/buscar_gato.webp';
import fishUrl from './assets/buscar_pez.webp';
import pottyUrl from './assets/buscar_orinal.webp';
import sockUrl from './assets/buscar_calcetin.webp';
import clockUrl from './assets/buscar_reloj.webp';
import cheeseUrl from './assets/buscar_queso.webp';
import cactusUrl from './assets/buscar_cactus.webp';

/** Las imágenes de "¡Busca!": lo que se ha perdido, sus imitaciones, los remates y los trastos. */

interface Art {
  url: string;
  /** Ancho en el montón, en píxeles de juego. */
  width: number;
  /** Lado de la imagen en el que está lo que la distingue: se voltea para que asome por ahí. */
  mark?: -1 | 1;
  /** Su escala en el montón, si no es `PILE_SCALE`: lo que además se ve grande en la cara. */
  pile?: number;
  /** Altura del centro que se alinea, de 0 a 1. */
  originY?: number;
}

const ART = {
  // La cadenita cuelga por debajo: se alinea por la montura, como su gemela.
  glasses: { url: glassesUrl, width: 86, mark: -1, originY: 0.34 },
  chainless: { url: chainlessUrl, width: 86 },
  goggles: { url: gogglesUrl, width: 88 },
  joke: { url: jokeUrl, width: 80 },
  monocle: { url: monocleUrl, width: 64, mark: 1 },
  eggs: { url: eggsUrl, width: 96 },
  teeth: { url: teethUrl, width: 80, mark: 1 },
  toothless: { url: toothlessUrl, width: 80 },
  lips: { url: lipsUrl, width: 76 },
  harmonica: { url: harmonicaUrl, width: 86 },
  fangs: { url: fangsUrl, width: 80 },
  corn: { url: cornUrl, width: 92 },
  // La cruz cuelga por debajo: se alinea por las cuentas, como el que no la tiene.
  rosary: { url: rosaryUrl, width: 72, mark: -1, originY: 0.33 },
  crossless: { url: crosslessUrl, width: 72 },
  pearls: { url: pearlsUrl, width: 76 },
  sausages: { url: sausagesUrl, width: 75 },
  pretzel: { url: pretzelUrl, width: 76 },
  mask: { url: maskUrl, width: 62, pile: 0.26 },
  swapped: { url: swappedUrl, width: 62, pile: 0.26 },
  boxers: { url: boxersUrl, width: 86 },
  sleep: { url: sleepUrl, width: 84 },
  black: { url: blackUrl, width: 84 },
} satisfies Record<string, Art>;
type ArtId = keyof typeof ART;

const LOST_ART: Record<Sought, Record<LostKind, ArtId>> = {
  glasses: {
    real: 'glasses',
    twin: 'chainless',
    decoyA: 'goggles',
    decoyB: 'joke',
    decoyC: 'monocle',
  },
  teeth: {
    real: 'teeth',
    twin: 'toothless',
    decoyA: 'lips',
    decoyB: 'harmonica',
    decoyC: 'fangs',
  },
  rosary: {
    real: 'rosary',
    twin: 'crossless',
    decoyA: 'pearls',
    decoyB: 'sausages',
    decoyC: 'pretzel',
  },
  mask: { real: 'mask', twin: 'swapped', decoyA: 'boxers', decoyB: 'sleep', decoyC: 'black' },
};

/** Los archivos van al triple de su tamaño en el montón: se ven más grandes en el bocadillo y la cara. */
const PILE_SCALE = 1 / 3;
const pileScale = (id: ArtId): number => (ART[id] as Art).pile ?? PILE_SCALE;

/** Los trastos del montón. Dos son objetos perdidos de otra partida: `banned` evita que coincidan. */
const ITEM_ART: Record<ItemKind, { key: string; url: string; scale?: number }> = {
  duck: { key: 'buscar-trasto-duck', url: duckUrl },
  cat: { key: 'buscar-trasto-cat', url: catUrl },
  fish: { key: 'buscar-trasto-fish', url: fishUrl },
  potty: { key: 'buscar-trasto-potty', url: pottyUrl },
  sock: { key: 'buscar-trasto-sock', url: sockUrl },
  clock: { key: 'buscar-trasto-clock', url: clockUrl },
  cheese: { key: 'buscar-trasto-cheese', url: cheeseUrl },
  cactus: { key: 'buscar-trasto-cactus', url: cactusUrl },
  teeth: { key: 'buscar-toothless', url: toothlessUrl, scale: PILE_SCALE },
  pants: { key: 'buscar-boxers', url: boxersUrl, scale: PILE_SCALE },
};
/** Los trastos, algo apagados, para que destaque lo que se busca. */
const ITEM_TINT = 0xccbfb4;
/** Lo máximo que cabe en el bocadillo, y a lo más la mitad del archivo, para no ampliar. */
const THOUGHT = { width: 134, height: 90, scale: 0.5 };
/** Desde dónde se recorta una punta, medido desde el centro del trasto. */
const TIP_FROM = 20;
/** Dónde acaba la punta: casi todo lo que se puede tocar. */
const TIP_END = ITEM.width / 2 + TIP - 4;

const key = (id: ArtId): string => `buscar-${id}`;

export function preloadArt(scene: Phaser.Scene): void {
  for (const id of Object.keys(ART) as ArtId[]) scene.load.image(key(id), ART[id].url);
  for (const { key: name, url } of Object.values(ITEM_ART)) {
    if (!Object.values(ART).some((art) => art.url === url)) scene.load.image(name, url);
  }
}

/** Un trasto del montón, centrado. */
export function itemArt(scene: Phaser.Scene, kind: ItemKind): Phaser.GameObjects.Image {
  const { key: name, scale = 0.5 } = ITEM_ART[kind];
  return scene.add.image(0, 0, name).setScale(scale).setTint(ITEM_TINT);
}

/**
 * La imagen, vuelta si hace falta para que su marca quede del lado `side`. Se voltea con una escala
 * horizontal negativa y no con `setFlipX`: en Phaser 4, este combinado con `setCrop` enseña otro trozo.
 */
function image(
  scene: Phaser.Scene,
  id: ArtId,
  side: number,
  scale = pileScale(id),
): Phaser.GameObjects.Image {
  const art: Art = ART[id];
  const mirror = art.mark !== undefined && art.mark !== side ? -1 : 1;
  const picture = scene.add.image(0, 0, key(id)).setOrigin(0.5, art.originY ?? 0.5);
  return picture.setScale(mirror * scale, scale);
}

/** El objeto o la imitación, centrado donde dice la lógica. `side` es el lado por el que asoma. */
export function lostArt(
  scene: Phaser.Scene,
  sought: Sought,
  kind: LostKind,
  side: number,
): Phaser.GameObjects.Image {
  return image(scene, LOST_ART[sought][kind], side);
}

/**
 * La punta que sobresale de un bulto: el extremo de la misma imagen. Se recorta lo demás para que no
 * asome por arriba ni por abajo de un trasto estrecho. Su (0, 0) es el centro del trasto.
 */
export function tipArt(
  scene: Phaser.Scene,
  sought: Sought,
  kind: LostKind,
  side: number,
): Phaser.GameObjects.Image {
  const id = LOST_ART[sought][kind];
  const picture = image(scene, id, side);
  const center = side * (TIP_END - ART[id].width / 2);
  const cut = picture.width / 2 + (side * TIP_FROM - center) / pileScale(id);
  const [from, to] = side > 0 ? [cut, picture.width] : [0, cut];
  // Volteada, el recorte va en espejo: se pide sobre la imagen sin voltear.
  const left = picture.scaleX < 0 ? picture.width - to : from;
  return picture.setX(center).setCrop(left, 0, to - from, picture.height);
}

/** El objeto en el bocadillo del personaje. */
export function thoughtArt(scene: Phaser.Scene, sought: Sought): Phaser.GameObjects.Image {
  const id = LOST_ART[sought].real;
  const { width, height } = scene.textures.getFrame(key(id));
  const scale = Math.min(THOUGHT.scale, THOUGHT.width / width, THOUGHT.height / height);
  // Centrado por el dibujo entero, no por la montura.
  return image(scene, id, 1, scale).setOrigin(0.5);
}

/** Lo que se pone en la cara: el objeto si lo encuentra y el remedio si no. */
const WORN: Record<
  Sought,
  Record<'happy' | 'failed', { id: ArtId; x?: number; y: number; scale: number }>
> = {
  glasses: {
    happy: { id: 'glasses', x: -8, y: 6, scale: 0.4 },
    failed: { id: 'eggs', x: -8, y: 6, scale: 0.36 },
  },
  teeth: {
    happy: { id: 'teeth', x: -10, y: 36, scale: 0.24 },
    failed: { id: 'corn', x: -10, y: 36, scale: 0.26 },
  },
  // Al cuello: el rosario, o una ristra de salchichas.
  rosary: {
    happy: { id: 'rosary', y: 58, scale: 0.4 },
    failed: { id: 'sausages', y: 58, scale: 0.4 },
  },
  mask: {
    happy: { id: 'mask', x: -3, y: -22, scale: 0.44 },
    failed: { id: 'boxers', x: -3, y: -48, scale: 0.44 },
  },
};

/** Centrado sobre la cabeza del personaje. Mientras busca, no lleva nada. */
export function wornArt(
  scene: Phaser.Scene,
  sought: Sought,
  mood: Mood,
): Phaser.GameObjects.Image | undefined {
  if (mood === 'seeking') return undefined;
  const { id, x = 0, y, scale } = WORN[sought][mood];
  return image(scene, id, 1, scale).setPosition(x, y);
}
