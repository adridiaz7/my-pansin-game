/**
 * El dibujo de las cosas del sueño: son imágenes (`tools/objetos/jefe_dormilon_*`). Mientras está borroso,
 * el sueño se pinta a manchas con las siluetas de `shapes.ts`, que miden lo mismo que las imágenes.
 */
import type * as Phaser from 'phaser';
import fenceUrl from '../../../assets/sprites/jefe_dormilon_valla.webp';
import clockUrl from '../../../assets/sprites/jefe_dormilon_despertador.webp';
import coinUrl from '../../../assets/sprites/jefe_dormilon_moneda.webp';
import cloudUrl from '../../../assets/sprites/jefe_dormilon_nube.webp';
import eyeUrl from '../../../assets/sprites/jefe_dormilon_ojo.webp';
import puffUrl from '../../../assets/sprites/jefe_dormilon_sueno.webp';
import sheepUrl from '../../../assets/sprites/jefe_dormilon_oveja.webp';
import jarUrl from '../../../assets/sprites/jefe_dormilon_tarro.webp';
import { COLORS, RENDER_SCALE } from '../../config';
import type { Point, Rect } from '../../ui/coords';
import { BODIES, isPart, PARTS, type Part, type Thing } from './logic';
import { DREAM_SCALE } from './layout';
import {
  BODY_ART,
  boundsOf,
  crownOf,
  dreamShapes,
  joints,
  PART_ALONE,
  PART_COLOR,
  partShapes,
  sidesOf,
} from './shapes';

/** Cada cosa soñada, por su nombre en la lógica. De los añadidos solo está la mitad izquierda. */
const THINGS = import.meta.glob<string>('../../../assets/sprites/jefe_dormilon_cosa_*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
const thingArt = (thing: Thing) => `dormilon-cosa-${thing}`;

/** El color de lo soñado: todo igual, para que solo se reconozca la forma. */
export const DREAM_COLOR = 0x5b4a8a;
export const CLOUD_COLOR = 0xdcd2ec;
/** Lo que sobresale el contorno de tinta por fuera de la silueta, en sus unidades. */
const OUTLINE = 4 / DREAM_SCALE;
/** Las imágenes están al tamaño del sueño; en las cartas van más pequeñas. */
export const CARD_ART_SCALE = 0.9 / DREAM_SCALE / RENDER_SCALE;
const CLOCK = 'dormilon-despertador';
const JAR_ART = 'dormilon-tarro';
const CLOUD_ART = 'dormilon-nube';
const COIN_ART = 'dormilon-moneda';
const EYE_ART = 'dormilon-ojo';
const PUFF_ART = 'dormilon-puff';
export const SHEEP_ART = 'dormilon-oveja';
export const FENCE_ART = 'dormilon-valla';
/** La esfera dentro de la imagen del despertador (las campanas quedan por encima) y su radio. */
const DIAL = { x: 0.47, y: 0.6, r: 23 };
/** El color del despertador callado: apagado, para que canten los que suenan. */
const ASLEEP = { tint: 0x8d8580, face: 0xc9bfae };

export function preloadNight(scene: Phaser.Scene): void {
  for (const thing of [...BODIES, ...PARTS]) {
    scene.load.image(
      thingArt(thing),
      THINGS[`../../../assets/sprites/jefe_dormilon_cosa_${thing}.webp`]!,
    );
  }
  scene.load.image(CLOCK, clockUrl);
  scene.load.image(JAR_ART, jarUrl);
  scene.load.image(CLOUD_ART, cloudUrl);
  scene.load.image(COIN_ART, coinUrl);
  scene.load.image(EYE_ART, eyeUrl);
  scene.load.image(PUFF_ART, puffUrl);
  scene.load.image(SHEEP_ART, sheepUrl);
  scene.load.image(FENCE_ART, fenceUrl);
}

const css = (color: number) => `#${color.toString(16).padStart(6, '0')}`;

type Bounds = ReturnType<typeof boundsOf>;

/** Una textura del tamaño del sueño, en las unidades de las siluetas. Se guarda para la próxima vez. */
function compose(
  scene: Phaser.Scene,
  key: string,
  { left, right, top, bottom }: Bounds,
  paint: (g: CanvasRenderingContext2D) => void,
): string {
  if (scene.textures.exists(key)) return key;
  const px = DREAM_SCALE * RENDER_SCALE;
  const width = Math.ceil((right - left + OUTLINE * 2) * px);
  const height = Math.ceil((bottom - top + OUTLINE * 2) * px);
  const texture = scene.textures.createCanvas(key, width, height)!;
  const g = texture.getContext();
  g.scale(px, px);
  g.translate(OUTLINE - left, OUTLINE - top);
  paint(g);
  texture.refresh();
  return key;
}

/** Pone una imagen donde estaría su silueta; `flip`, del revés. */
function place(
  scene: Phaser.Scene,
  g: CanvasRenderingContext2D,
  thing: Thing,
  { left, right, top, bottom }: Bounds,
  flip = false,
): void {
  const image = scene.textures.get(thingArt(thing)).getSourceImage() as HTMLImageElement;
  const [width, height] = [right - left + OUTLINE * 2, bottom - top + OUTLINE * 2];
  g.save();
  g.translate((left + right) / 2, top - OUTLINE);
  if (flip) g.scale(-1, 1);
  g.drawImage(image, -width / 2, 0, width, height);
  g.restore();
}

const placePair = (
  scene: Phaser.Scene,
  g: CanvasRenderingContext2D,
  part: Part,
  sides: readonly Bounds[],
) => sides.forEach((side, i) => place(scene, g, part, side, i === 1));

/** El dibujo de una carta; se enseña a `CARD_ART_SCALE`. */
export function cardTexture(scene: Phaser.Scene, thing: Thing): string {
  if (!isPart(thing)) return thingArt(thing);
  const shapes = PART_ALONE[thing];
  return compose(scene, `dormilon-carta-${thing}`, boundsOf(shapes), (g) =>
    placePair(scene, g, thing, sidesOf(shapes)),
  );
}

/** Lo soñado, ya claro: el objeto y, si es una mezcla, lo que lleva pegado. */
export function dreamTexture(scene: Phaser.Scene, things: readonly Thing[]): string {
  const key = `dormilon-sueno-${things.join('-')}`;
  return compose(scene, key, boundsOf(dreamShapes(things)), (g) => {
    for (const thing of things) {
      if (isPart(thing)) continue;
      const { shapes } = BODY_ART[thing];
      const body = boundsOf(shapes);
      const part = things.find(isPart);
      const sides = part ? sidesOf(partShapes(part, body, crownOf(shapes))) : [];
      if (part) {
        g.lineCap = 'round';
        for (const [extra, color] of [
          [OUTLINE * 1.4, COLORS.ink],
          [0, PART_COLOR[part]],
        ] as const) {
          g.strokeStyle = css(color);
          for (const joint of joints(part, shapes)) {
            if (joint.kind !== 'line') continue;
            g.lineWidth = joint.width + extra;
            g.beginPath();
            for (const { x, y } of joint.points) g.lineTo(x, y);
            g.stroke();
          }
        }
        // Las ruedas van por delante; lo demás sale de detrás.
        if (part !== 'ruedas') placePair(scene, g, part, sides);
      }
      place(scene, g, thing, body);
      if (part === 'ruedas') placePair(scene, g, part, sides);
    }
  });
}

const centered = ({ x, y, width, height }: Rect): Point => ({
  x: x + width / 2,
  y: y + height / 2,
});

/** La nube del sueño, llenando su sitio. */
export function addCloud(scene: Phaser.Scene, rect: Rect) {
  const { x, y } = centered(rect);
  return scene.add.image(x, y, CLOUD_ART).setDisplaySize(rect.width, rect.height + 24);
}

/** La moneda, con la luna dentro del radio `r`. */
export const addCoin = (scene: Phaser.Scene, { x, y, r }: Point & { r: number }) =>
  scene.add.image(x, y, COIN_ART).setDisplaySize((r + 5) * 2, (r + 5) * 2);

/** Su ojo; quien lo use lo abre y lo cierra con `scaleY`. */
export const addEye = (scene: Phaser.Scene, { x, y }: Point) =>
  scene.add.image(x, y, EYE_ART).setScale(1 / RENDER_SCALE);

/** Una bolita de sueño del tarro, para teñir. */
export const addPuff = (scene: Phaser.Scene) => scene.add.image(0, 0, PUFF_ART);
/** Lo que mide el archivo de la bolita, sin el margen. */
export const PUFF_SIZE = 64;

export interface Clock {
  readonly root: Phaser.GameObjects.Container;
  readonly legs: Phaser.GameObjects.Graphics;
  readonly image: Phaser.GameObjects.Image;
  readonly over: Phaser.GameObjects.Graphics;
}

/** Un despertador: la imagen y, por detrás y por delante, lo que se mueve. */
export function addClock(scene: Phaser.Scene): Clock {
  const legs = scene.add.graphics();
  const image = scene.add
    .image(0, 0, CLOCK)
    .setOrigin(DIAL.x, DIAL.y)
    .setScale(1 / RENDER_SCALE);
  const over = scene.add.graphics();
  return { root: scene.add.container(0, 0, [legs, image, over]), legs, image, over };
}

/** Lo pone en `at` (el centro de la esfera). `runner`: el saltarín, que enseña los pies. */
export function poseClock(
  { root, legs, image, over }: Clock,
  at: Point,
  { ringing, runner, timeMs }: { ringing: boolean; runner: boolean; timeMs: number },
): void {
  root.setPosition(
    at.x + (ringing ? Math.sin(timeMs / (runner ? 22 : 34) + at.y) * 3 : 0),
    at.y - (runner && ringing ? Math.abs(Math.sin(timeMs / 90)) * 7 : 0),
  );
  if (ringing) image.clearTint();
  else image.setTint(ASLEEP.tint);
  legs.clear();
  over.clear();
  // Las patas del saltarín, zapatillas y todo.
  if (runner) {
    legs.lineStyle(9, COLORS.ink);
    for (const side of [-1, 1]) {
      legs.lineBetween(side * 18, 22, side * 32, 42);
      over.fillStyle(COLORS.ink).fillEllipse(side * 36, 42, 24, 12);
      over.fillStyle(COLORS.timer).fillEllipse(side * 36, 42, 17, 6);
    }
  }
  if (ringing) {
    // Las ondas del ruido.
    const wave = (timeMs / 260) % 1;
    over.lineStyle(3, COLORS.ink, 1 - wave);
    for (const side of [-1, 1]) {
      const from = side * (42 + wave * 9);
      over.lineBetween(from, -18, from + side * 6, -27);
      over.lineBetween(from, 0, from + side * 9, 0);
    }
  } else {
    // Callado: dos ojos cerrados sobre la esfera.
    over.fillStyle(ASLEEP.face).fillCircle(0, 0, DIAL.r - 2);
    // Párpados curvados hacia abajo y boca de ronquido: dormido, no enfadado.
    over.lineStyle(3, COLORS.ink);
    for (const side of [-1, 1]) {
      over.beginPath();
      over.arc(side * 9, -5, 6, Math.PI * 0.15, Math.PI * 0.85);
      over.strokePath();
    }
    over.strokeCircle(0, 10, 4);
  }
}

/** El tarro vacío, apoyado en la base de su caja: los sueños se pintan encima. */
export const addJar = (scene: Phaser.Scene, { x, y, width, height }: Rect) =>
  scene.add
    .image(x + width / 2, y + height + 8, JAR_ART)
    .setOrigin(0.5, 1)
    .setScale(1 / RENDER_SCALE);

export const dreamBounds = (things: readonly Thing[]) => boundsOf(dreamShapes(things));
