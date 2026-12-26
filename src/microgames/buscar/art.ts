import * as Phaser from 'phaser';
import type { Mood } from './faces';
import { ITEM, TIP, type LostKind, type Sought } from './logic';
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

/** Las gafas y la dentadura, con sus imitaciones y sus remates, que ya son imágenes. */

export type ArtSought = Extract<Sought, 'glasses' | 'teeth'>;
export const hasArt = (sought: Sought): sought is ArtSought =>
  sought === 'glasses' || sought === 'teeth';

interface Art {
  url: string;
  /** Ancho en el montón, en píxeles de juego. */
  width: number;
  /** Lado de la imagen en el que está lo que la distingue: se voltea para que asome por ahí. */
  mark?: -1 | 1;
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
} satisfies Record<string, Art>;
type ArtId = keyof typeof ART;

const LOST_ART: Record<ArtSought, Record<LostKind, ArtId>> = {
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
};

/** Los archivos van al triple de su tamaño en el montón: se ven más grandes en el bocadillo y la cara. */
const PILE_SCALE = 1 / 3;
/** Lo máximo que cabe en el bocadillo, y a lo más la mitad del archivo, para no ampliar. */
const THOUGHT = { width: 134, height: 90, scale: 0.5 };
/** Desde dónde se recorta una punta, medido desde el centro del trasto. */
const TIP_FROM = 20;
/** Dónde acaba la punta: casi todo lo que se puede tocar. */
const TIP_END = ITEM.width / 2 + TIP - 4;

const key = (id: ArtId): string => `buscar-${id}`;

export function preloadArt(scene: Phaser.Scene): void {
  for (const id of Object.keys(ART) as ArtId[]) scene.load.image(key(id), ART[id].url);
}

/**
 * La imagen, vuelta si hace falta para que su marca quede del lado `side`. Se voltea con una escala
 * horizontal negativa y no con `setFlipX`: en Phaser 4, este combinado con `setCrop` enseña otro trozo.
 */
function image(
  scene: Phaser.Scene,
  id: ArtId,
  side: number,
  scale = PILE_SCALE,
): Phaser.GameObjects.Image {
  const art: Art = ART[id];
  const mirror = art.mark !== undefined && art.mark !== side ? -1 : 1;
  const picture = scene.add.image(0, 0, key(id)).setOrigin(0.5, art.originY ?? 0.5);
  return picture.setScale(mirror * scale, scale);
}

/** El objeto o la imitación, centrado donde dice la lógica. `side` es el lado por el que asoma. */
export function lostArt(
  scene: Phaser.Scene,
  sought: ArtSought,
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
  sought: ArtSought,
  kind: LostKind,
  side: number,
): Phaser.GameObjects.Image {
  const id = LOST_ART[sought][kind];
  const picture = image(scene, id, side);
  const center = side * (TIP_END - ART[id].width / 2);
  const cut = picture.width / 2 + (side * TIP_FROM - center) / PILE_SCALE;
  const [from, to] = side > 0 ? [cut, picture.width] : [0, cut];
  // Volteada, el recorte va en espejo: se pide sobre la imagen sin voltear.
  const left = picture.scaleX < 0 ? picture.width - to : from;
  return picture.setX(center).setCrop(left, 0, to - from, picture.height);
}

/** El objeto en el bocadillo del personaje. */
export function thoughtArt(scene: Phaser.Scene, sought: ArtSought): Phaser.GameObjects.Image {
  const id = LOST_ART[sought].real;
  const { width, height } = scene.textures.getFrame(key(id));
  const scale = Math.min(THOUGHT.scale, THOUGHT.width / width, THOUGHT.height / height);
  // Centrado por el dibujo entero, no por la montura.
  return image(scene, id, 1, scale).setOrigin(0.5);
}

/** Lo que se pone en la cara: el objeto si lo encuentra y el remedio si no. */
const WORN: Record<
  ArtSought,
  Record<'happy' | 'failed', { id: ArtId; y: number; scale: number }>
> = {
  glasses: {
    happy: { id: 'glasses', y: -8, scale: 0.5 },
    failed: { id: 'eggs', y: -8, scale: 0.46 },
  },
  teeth: {
    happy: { id: 'teeth', y: 52, scale: 0.36 },
    failed: { id: 'corn', y: 40, scale: 0.36 },
  },
};

/** Centrado sobre la cabeza del personaje. Mientras busca, no lleva nada. */
export function wornArt(
  scene: Phaser.Scene,
  sought: ArtSought,
  mood: Mood,
): Phaser.GameObjects.Image | undefined {
  if (mood === 'seeking') return undefined;
  const { id, y, scale } = WORN[sought][mood];
  return image(scene, id, 1, scale).setY(y);
}
