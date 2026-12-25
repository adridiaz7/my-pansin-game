/**
 * El dibujo de las cosas del sueño: las siluetas y la nube, por código; el despertador, el tarro, la oveja
 * y la valla son imágenes (`tools/objetos/jefe_dormilon_*`).
 */
import type * as Phaser from 'phaser';
import fenceUrl from '../../../assets/sprites/jefe_dormilon_valla.webp';
import clockUrl from '../../../assets/sprites/jefe_dormilon_despertador.webp';
import sheepUrl from '../../../assets/sprites/jefe_dormilon_oveja.webp';
import jarUrl from '../../../assets/sprites/jefe_dormilon_tarro.webp';
import { COLORS, RENDER_SCALE } from '../../config';
import type { Point, Rect } from '../../ui/coords';
import { isPart, type Thing } from './logic';
import {
  BODY_ART,
  covers,
  PART_ALONE,
  PART_COLOR,
  boundsOf,
  dreamShapes,
  type Shape,
} from './shapes';

/** El color de lo soñado: todo igual, para que solo se reconozca la forma. */
export const DREAM_COLOR = 0x5b4a8a;
export const CLOUD_COLOR = 0xf4eefc;
const INK_WIDTH = 3;
const CLOCK = 'dormilon-despertador';
const JAR_ART = 'dormilon-tarro';
export const SHEEP_ART = 'dormilon-oveja';
export const FENCE_ART = 'dormilon-valla';
/** La esfera dentro de la imagen del despertador (las campanas quedan por encima) y su radio. */
const DIAL = { x: 0.47, y: 0.6, r: 23 };
/** El color del despertador callado: apagado, para que canten los que suenan. */
const ASLEEP = { tint: 0x8d8580, face: 0xc9bfae };

export function preloadNight(scene: Phaser.Scene): void {
  scene.load.image(CLOCK, clockUrl);
  scene.load.image(JAR_ART, jarUrl);
  scene.load.image(SHEEP_ART, sheepUrl);
  scene.load.image(FENCE_ART, fenceUrl);
}

const css = (color: number) => `#${color.toString(16).padStart(6, '0')}`;

/**
 * Una textura con la silueta, centrada en su caja: relleno, contorno de tinta y adornos. Se pinta punto a
 * punto con la misma regla que la nube borrosa, así los agujeros salen igual, y se guarda para la próxima.
 */
function silhouette(
  scene: Phaser.Scene,
  key: string,
  shapes: readonly Shape[],
  detail: readonly Shape[],
  color: number,
  scale: number,
): string {
  if (scene.textures.exists(key)) return key;
  const { left, right, top, bottom } = boundsOf(shapes);
  const px = scale * RENDER_SCALE;
  const edge = INK_WIDTH * RENDER_SCALE;
  const width = Math.ceil((right - left) * px) + edge * 2;
  const height = Math.ceil((bottom - top) * px) + edge * 2;
  const texture = scene.textures.createCanvas(key, width, height)!;
  const g = texture.getContext();
  const filled = new Uint8Array(width * height);
  const each = (paint: (x: number, y: number, unitX: number, unitY: number) => void) => {
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++)
        paint(x, y, left + (x + 0.5 - edge) / px, top + (y + 0.5 - edge) / px);
  };
  each((x, y, unitX, unitY) => {
    if (covers(shapes, unitX, unitY)) filled[y * width + x] = 1;
  });
  const ring = Array.from({ length: 16 }, (_, i) => ({
    x: Math.round(Math.cos((i / 16) * Math.PI * 2) * edge),
    y: Math.round(Math.sin((i / 16) * Math.PI * 2) * edge),
  }));
  each((x, y, unitX, unitY) => {
    if (filled[y * width + x]) {
      g.fillStyle = css(covers(detail, unitX, unitY) ? COLORS.ink : color);
    } else {
      const near = ring.some(({ x: dx, y: dy }) => {
        const [nx, ny] = [x + dx, y + dy];
        return nx >= 0 && ny >= 0 && nx < width && ny < height && filled[ny * width + nx];
      });
      if (!near) return;
      g.fillStyle = css(COLORS.ink);
    }
    g.fillRect(x, y, 1, 1);
  });
  texture.refresh();
  return key;
}

/** El dibujo en color de una carta. */
export function cardTexture(scene: Phaser.Scene, thing: Thing): string {
  const key = `dormilon-carta-${thing}`;
  if (isPart(thing)) return silhouette(scene, key, PART_ALONE[thing], [], PART_COLOR[thing], 0.95);
  const { shapes, detail = [], color } = BODY_ART[thing];
  return silhouette(scene, key, shapes, detail, color, 0.9);
}

/** Lo soñado, ya claro: la misma silueta, grande y de un solo color. */
export const dreamTexture = (scene: Phaser.Scene, things: readonly Thing[], scale: number) =>
  silhouette(
    scene,
    `dormilon-sueno-${things.join('-')}`,
    dreamShapes(things),
    [],
    DREAM_COLOR,
    scale,
  );

/** Una nube: bolas con contorno de tinta. */
export function drawCloud(g: Phaser.GameObjects.Graphics, rect: Rect, color: number) {
  const { x, y, width, height } = rect;
  const [cx, cy] = [x + width / 2, y + height / 2];
  const puffs = Array.from({ length: 14 }, (_, i) => {
    const angle = (i / 14) * Math.PI * 2;
    return {
      x: cx + Math.cos(angle) * (width / 2 - 38),
      y: cy + Math.sin(angle) * (height / 2 - 36),
      r: i % 2 ? 36 : 32,
    };
  });
  for (const [fill, grow] of [
    [COLORS.ink, 4],
    [color, 0],
  ] as const) {
    g.fillStyle(fill);
    for (const puff of puffs) g.fillCircle(puff.x, puff.y, puff.r + grow);
    g.fillEllipse(cx, cy, width - 64 + grow * 2, height - 50 + grow * 2);
  }
}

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
