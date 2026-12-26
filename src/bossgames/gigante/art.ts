/** Los dibujos de «Partida de rol»: todo son imágenes (`tools/objetos/jefe_gigante_*`). */
import * as Phaser from 'phaser';
import bigUrl from '../../../assets/sprites/jefe_gigante_dado.webp';
import goldUrl from '../../../assets/sprites/jefe_gigante_dado_oro.webp';
import stoneUrl from '../../../assets/sprites/jefe_gigante_dado_piedra.webp';
import bugUrl from '../../../assets/sprites/jefe_gigante_bicho.webp';
import chestUrl from '../../../assets/sprites/jefe_gigante_cofre.webp';
import bigChestUrl from '../../../assets/sprites/jefe_gigante_cofre_grande.webp';
import trackUrl from '../../../assets/sprites/jefe_gigante_cerrojo.webp';
import knobUrl from '../../../assets/sprites/jefe_gigante_pomo.webp';
import handUrl from '../../../assets/sprites/jefe_gigante_mano.webp';
import book1Url from '../../../assets/sprites/jefe_gigante_manual_1.webp';
import book2Url from '../../../assets/sprites/jefe_gigante_manual_2.webp';
import book3Url from '../../../assets/sprites/jefe_gigante_manual_3.webp';
import book4Url from '../../../assets/sprites/jefe_gigante_manual_4.webp';
import book5Url from '../../../assets/sprites/jefe_gigante_manual_5.webp';
import book6Url from '../../../assets/sprites/jefe_gigante_manual_6.webp';
import wingsDownUrl from '../../../assets/sprites/jefe_gigante_paloma_alas_abajo.webp';
import wingsUpUrl from '../../../assets/sprites/jefe_gigante_paloma_alas_arriba.webp';
import scrollUrl from '../../../assets/sprites/jefe_gigante_pergamino.webp';
import helmetUrl from '../../../assets/sprites/jefe_gigante_yelmo.webp';
import { COLORS, RENDER_SCALE } from '../../config';
import type { Point } from '../../ui/coords';
import { BOLTS } from './layout';

/**
 * `big`: el dado de la mesa; `gold` y `stone`: los pequeños. `radius`: el que mide cada imagen al doble
 * de su tamaño (del centro a la punta de arriba).
 */
const DICE = {
  big: { key: 'gigante-dado', url: bigUrl, radius: 92 },
  gold: { key: 'gigante-dado-oro', url: goldUrl, radius: 36 },
  stone: { key: 'gigante-dado-piedra', url: stoneUrl, radius: 36 },
} as const;

const THINGS = {
  bug: bugUrl,
  hand: handUrl,
  wingsUp: wingsUpUrl,
  wingsDown: wingsDownUrl,
  chest: chestUrl,
  bigChest: bigChestUrl,
  track: trackUrl,
  knob: knobUrl,
  helmet: helmetUrl,
  scroll: scrollUrl,
};
const BOOKS = [book1Url, book2Url, book3Url, book4Url, book5Url, book6Url];
const keyOf = (name: string) => `gigante-${name}`;

export function preloadArt(scene: Phaser.Scene): void {
  for (const { key, url } of Object.values(DICE)) scene.load.image(key, url);
  for (const [name, url] of Object.entries(THINGS)) scene.load.image(keyOf(name), url);
  BOOKS.forEach((url, i) => scene.load.image(keyOf(`manual-${i}`), url));
}

/** Un dado de veinte centrado en el origen; el número lo pone quien lo usa. */
export function addDie(scene: Phaser.Scene, kind: keyof typeof DICE, radius: number) {
  const die = DICE[kind];
  return scene.add.image(0, 0, die.key).setScale(radius / die.radius / RENDER_SCALE);
}

/** Los colores de los manuales, para el confeti. */
export const BOOKLET_COLORS = [0xb04a34, 0x4f7a3c, 0x4a6d8c, 0xd8a030, 0x6a3a6a, 0x2f7a74];

const thing = (scene: Phaser.Scene, name: string) =>
  scene.add.image(0, 0, keyOf(name)).setScale(1 / RENDER_SCALE);

/** Dentro de un contenedor, quien la use puede escalarla sin saber cuánto mide el archivo. */
const boxed = (scene: Phaser.Scene, ...images: Phaser.GameObjects.Image[]) =>
  scene.add.container(0, 0, images);

/** Un manual, centrado; `ghost` es el hueco que lo espera: su silueta. */
export function addBooklet(scene: Phaser.Scene, index: number, ghost = false) {
  const book = thing(scene, `manual-${index}`);
  if (ghost) book.setTint(COLORS.ink).setTintMode(Phaser.TintModes.FILL).setAlpha(0.4);
  return boxed(scene, book);
}

/** El bicho de «¡ATACA!». */
export const addBug = (scene: Phaser.Scene) => boxed(scene, thing(scene, 'bug'));

/** Lo que cae con los cascotes en la pifia. */
export const addDebris = (scene: Phaser.Scene) =>
  (['chest', 'helmet', 'scroll'] as const).map((name) => thing(scene, name));

export type BoltState = 'locked' | 'current' | 'open';

/** El tinte de cada pomo: apagado el que aún no toca, dorado el que se arrastra y verde el abierto. */
const KNOB_TINTS = { locked: 0x8a8f96, current: 0xffffff, open: 0xa4e07c };

export interface Chest {
  /** Va debajo de las flechas. */
  readonly root: Phaser.GameObjects.Container;
  /** Van encima de las flechas. */
  readonly knobs: Phaser.GameObjects.Container;
  setKnob(bolt: number, at: Point, state: BoltState): void;
}

/** El cofre de «¡ABRE!», con una guía por cerrojo y un pomo que corre por cada una. */
export function addChest(scene: Phaser.Scene): Chest {
  const middle = (BOLTS.y[0] + BOLTS.y[1]) / 2;
  const box = thing(scene, 'bigChest').setPosition(BOLTS.x + BOLTS.travel / 2, middle);
  // Un poco más bajo que su archivo, para no tapar la palabra ni el pie.
  box.setScale(box.scaleX, 0.85 * box.scaleY);
  const tracks = BOLTS.y.map((y) =>
    thing(scene, 'track').setPosition(BOLTS.x + BOLTS.travel / 2, y),
  );
  const knobs = BOLTS.y.map(() => thing(scene, 'knob'));
  return {
    root: boxed(scene, box, ...tracks),
    knobs: boxed(scene, ...knobs),
    setKnob(bolt, { x, y }, state) {
      knobs[bolt]!.setPosition(x, y).setTint(KNOB_TINTS[state]);
    },
  };
}

export interface Pigeon {
  readonly root: Phaser.GameObjects.Container;
  /** `flap`: de -1 (alas abajo) a 1 (arriba). */
  flap(flap: number): void;
}

/** La paloma sin cabeza. Los dos dibujos coinciden en el cuello, para que el cuerpo no salte. */
export function addPigeon(scene: Phaser.Scene): Pigeon {
  const up = thing(scene, 'wingsUp').setOrigin(0).setPosition(-53, -59);
  const down = thing(scene, 'wingsDown').setOrigin(0).setPosition(-55, -29);
  return {
    root: boxed(scene, up, down),
    flap(flap) {
      up.setVisible(flap > 0);
      down.setVisible(flap <= 0);
    },
  };
}

/** La mano de la compañera, con la punta del dedo en el origen. */
export const addHand = (scene: Phaser.Scene) =>
  boxed(scene, thing(scene, 'hand').setOrigin(0.97, 0.36));
