/**
 * Los dibujos de «Ramen contra ventanas»: los ingredientes, la bandeja, el cuenco y los palillos son imágenes
 * (`tools/objetos/jefe_informatico_*`). Lo que ya está dentro del cuenco usa la pieza cuando se entiende
 * así; el caldo, los fideos sueltos y la cebolleta picada se pintan por código.
 */
import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { drawBox, inkText } from '../../ui/day/panelParts';
import trayUrl from '../../../assets/sprites/jefe_informatico_bandeja.webp';
import stickUrl from '../../../assets/sprites/jefe_informatico_palillos.webp';
import porkUrl from '../../../assets/sprites/jefe_informatico_cerdo.webp';
import scallionUrl from '../../../assets/sprites/jefe_informatico_cebolleta.webp';
import bowlUrl from '../../../assets/sprites/jefe_informatico_cuenco.webp';
import noodlesUrl from '../../../assets/sprites/jefe_informatico_fideos.webp';
import eggUrl from '../../../assets/sprites/jefe_informatico_huevo.webp';
import halfEggUrl from '../../../assets/sprites/jefe_informatico_medio_huevo.webp';
import noriUrl from '../../../assets/sprites/jefe_informatico_alga.webp';
import narutoUrl from '../../../assets/sprites/jefe_informatico_naruto.webp';
import brothUrl from '../../../assets/sprites/jefe_informatico_olla.webp';
import { addFrontTexture } from '../../ui/cutTexture';
import { BOWL, TRAY } from './layout';
import type { Ingredient } from './logic';

export const GREY = 0xa79f96;
export const WINDOW = 0xd9d4cc;
export const TITLE_BARS = [0x3f5f9e, 0x7a4a9e, 0x2f7d74, 0xb04a34] as const;

const INK = 4;
const BROTH = { fill: 0xd98a2b, shine: 0xf2b552 };
const NOODLE = 0xf6d66b;
const SCALLION = { dark: 0x274a2c, fill: 0x6fae3c, light: 0xbfe08a };

const key = (name: string) => `informatico-${name}`;
const IMAGES: Readonly<Record<Ingredient | 'halfEgg' | 'bowl' | 'tray' | 'stick', string>> = {
  broth: brothUrl,
  noodles: noodlesUrl,
  egg: eggUrl,
  halfEgg: halfEggUrl,
  nori: noriUrl,
  naruto: narutoUrl,
  scallion: scallionUrl,
  pork: porkUrl,
  bowl: bowlUrl,
  tray: trayUrl,
  stick: stickUrl,
};

export function preloadRamen(scene: Phaser.Scene): void {
  for (const [name, url] of Object.entries(IMAGES)) scene.load.image(key(name), url);
}

/**
 * Las piezas sueltas se guardan para verse a media escala en su mayor tamaño, el que lleva el dedo (×1,25):
 * a tamaño 1 van a 0,4.
 */
const LOOSE = 0.4;

/** El ingrediente suelto, centrado en el origen. */
export const addIngredient = (scene: Phaser.Scene, ingredient: Ingredient) =>
  scene.add.image(0, 0, key(ingredient)).setScale(LOOSE);

/** El centro de la boca del cuenco dibujado, en la mesa. */
export const MOUTH = { x: BOWL.x, y: BOWL.y - 6 };
/** En píxeles del archivo del cuenco (552×417): la boca por dentro. */
const INSIDE = { cx: 276, cy: 96, rx: 234, ry: 64 };
const BOWL_HEIGHT = 417;

/** El cuenco: entero, detrás de la comida, o solo lo de delante, que tapa lo que sobresale por abajo. */
export function addBowl(scene: Phaser.Scene, front = false): Phaser.GameObjects.Image {
  const texture = front
    ? addFrontTexture(scene, key('bowl'), key('bowl-front'), INSIDE)
    : key('bowl');
  return scene.add
    .image(MOUTH.x, MOUTH.y, texture)
    .setOrigin(0.5, INSIDE.cy / BOWL_HEIGHT)
    .setScale(0.5);
}

/** La bandeja de nueve huecos, que son los de `cellRect`. */
export const addTray = (scene: Phaser.Scene) =>
  scene.add.image(TRAY.x, TRAY.y, key('tray')).setOrigin(0).setDisplaySize(TRAY.width, TRAY.height);

/** Los palillos clavados en el cuenco: el mismo palo dos veces, un poco abiertos. */
export const addSticks = (scene: Phaser.Scene) =>
  scene.add.container(
    MOUTH.x,
    MOUTH.y,
    [
      [18, 6, 0.02],
      [2, 0, -0.14],
    ].map(([x, y, turn]) =>
      scene.add.image(x!, y!, key('stick')).setOrigin(0.04, 0.96).setRotation(turn!).setScale(0.5),
    ),
  );

const vector = (x: number, y: number) => new Phaser.Math.Vector2(x, y);

/** Una raya gruesa con contorno de tinta. */
function strand(
  g: Phaser.GameObjects.Graphics,
  points: Phaser.Math.Vector2[],
  fill: number,
  width: number,
) {
  g.lineStyle(width + INK, COLORS.ink).strokePoints(points);
  g.lineStyle(width, fill).strokePoints(points);
}

const wave = (x: number, y: number, length: number, amplitude: number, phase: number) =>
  Array.from({ length: 13 }, (_, i) =>
    vector(x + (i / 12) * length, y + Math.sin(i * 1.3 + phase) * amplitude),
  );

/** Cómo se ve cada ingrediente ya dentro del cuenco, con (0, 0) en el centro de la boca. */
export function addInBowl(
  scene: Phaser.Scene,
  ingredient: Ingredient,
): Phaser.GameObjects.Container {
  const g = scene.add.graphics();
  const piece = (name: Ingredient | 'halfEgg', x: number, y: number, size = 1) =>
    scene.add.image(x, y, key(name)).setScale(size / 2);
  const parts = ((): Phaser.GameObjects.GameObject[] => {
    switch (ingredient) {
      case 'broth':
        g.fillStyle(BROTH.fill).fillEllipse(0, 3, 228, 58);
        g.fillStyle(BROTH.shine).fillEllipse(-56, 13, 66, 13);
        for (const [x, y] of [
          [66, 14],
          [88, 4],
          [-20, 22],
          [20, -17],
        ])
          g.fillCircle(x!, y!, 4);
        return [g];
      case 'noodles':
        for (let i = 0; i < 6; i++)
          strand(g, wave(-90 + (i % 2) * 14, -10 + i * 6, 164, 5, i * 2), NOODLE, 5);
        return [g];
      case 'egg':
        return [piece('halfEgg', -62, -6), piece('halfEgg', -30, 14, 0.9).setRotation(-0.3)];
      case 'nori':
        return [
          piece('nori', 46, -32, 0.95).setRotation(0.12),
          piece('nori', 80, -24, 0.9).setRotation(0.34),
        ];
      case 'naruto': {
        const slice = piece('naruto', 8, -10, 0.9);
        slice.scaleY *= 0.7;
        return [slice];
      }
      case 'scallion':
        for (let i = 0; i < 16; i++) {
          const x = -34 + ((i * 37) % 108);
          const y = -4 + ((i * 23) % 28);
          g.fillStyle(COLORS.ink).fillEllipse(x, y, 22, 16);
          g.fillStyle(i % 3 ? SCALLION.fill : SCALLION.light).fillEllipse(x, y, 16, 10);
          g.fillStyle(SCALLION.dark).fillEllipse(x, y, 6, 4);
        }
        return [g];
      case 'pork':
        return [
          [60, -2],
          [42, 13],
        ].map(([x, y]) => {
          const slice = piece('pork', x!, y!, 0.95);
          slice.scaleY *= 0.62;
          return slice;
        });
    }
  })();
  if (!parts.includes(g)) g.destroy();
  return scene.add.container(MOUTH.x, MOUTH.y, parts);
}

/** Los dos botones de las preguntas, en pequeño: el grande y verde, y el gris. Para el intermedio. */
export function drawAnswers(
  scene: Phaser.Scene,
  into: Phaser.GameObjects.Container,
  yes: string,
  no: string,
): void {
  const g = scene.add.graphics();
  drawBox(g, { x: -52, y: -44, width: 104, height: 50 }, COLORS.good, 12);
  drawBox(g, { x: -30, y: 16, width: 60, height: 30 }, GREY, 8);
  into.add([g, inkText(scene, 0, -19, no, 28), inkText(scene, 0, 31, yes, 16)]);
}
