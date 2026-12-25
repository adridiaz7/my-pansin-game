/** El dibujo de las cosas del sueño: siluetas a textura, despertadores, nube y tarro. */
import type * as Phaser from 'phaser';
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

/** Un despertador centrado en `at`. `runner`: el saltarín, que enseña los pies. */
export function drawClock(
  g: Phaser.GameObjects.Graphics,
  at: Point,
  { ringing, runner, timeMs }: { ringing: boolean; runner: boolean; timeMs: number },
) {
  const x = at.x + (ringing ? Math.sin(timeMs / (runner ? 22 : 34) + at.y) * 3 : 0);
  const y = at.y - (runner && ringing ? Math.abs(Math.sin(timeMs / 90)) * 7 : 0);
  const body = ringing ? COLORS.button : 0x8a7f78;
  // Las patas: el saltarín, zapatillas y todo.
  g.lineStyle(9, COLORS.ink);
  for (const side of [-1, 1]) {
    g.lineBetween(x + side * 18, y + 22, x + side * (runner ? 30 : 26), y + 40);
    if (runner) g.fillStyle(COLORS.ink).fillEllipse(x + side * 36, y + 41, 24, 12);
    if (runner) g.fillStyle(COLORS.timer).fillEllipse(x + side * 36, y + 41, 17, 6);
  }
  for (const side of [-1, 1]) {
    g.fillStyle(COLORS.ink).fillCircle(x + side * 24, y - 30, 17);
    g.fillStyle(COLORS.timer).fillCircle(x + side * 24, y - 30, 13);
  }
  g.fillStyle(COLORS.ink).fillCircle(x, y, 37);
  g.fillStyle(body).fillCircle(x, y, 33);
  g.fillStyle(COLORS.flour).fillCircle(x, y, 24);
  g.lineStyle(4, COLORS.ink);
  if (ringing) {
    g.lineBetween(x, y, x, y - 17);
    g.lineBetween(x, y, x + 12, y + 5);
    // El badajo y las ondas del ruido.
    g.fillStyle(COLORS.ink).fillCircle(x + Math.sin(timeMs / 30) * 8, y - 40, 5);
    const wave = (timeMs / 260) % 1;
    g.lineStyle(3, COLORS.ink, 1 - wave);
    for (const side of [-1, 1]) {
      const from = x + side * (44 + wave * 9);
      g.lineBetween(from, y - 18, from + side * 6, y - 27);
      g.lineBetween(from, y, from + side * 9, y);
    }
  } else {
    // Callado: dos ojos cerrados.
    g.lineBetween(x - 14, y - 2, x - 5, y + 3);
    g.lineBetween(x + 14, y - 2, x + 5, y + 3);
    g.lineBetween(x - 6, y + 12, x + 6, y + 12);
  }
}

/** El tarro, sin lo de dentro. */
export function drawJar(back: Phaser.GameObjects.Graphics, rect: Rect) {
  const { x, y, width, height } = rect;
  back.fillStyle(COLORS.ink).fillRoundedRect(x - 4, y - 4, width + 8, height + 8, 20);
  back.fillStyle(0x3a2e52).fillRoundedRect(x, y, width, height, 16);
  back.fillStyle(COLORS.ink).fillRoundedRect(x + 8, y - 20, width - 16, 20, 6);
  back.fillStyle(COLORS.counterEdge).fillRoundedRect(x + 12, y - 16, width - 24, 12, 4);
}

export const dreamBounds = (things: readonly Thing[]) => boundsOf(dreamShapes(things));
