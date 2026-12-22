import type { Point, Rect } from '../coords';
import type { ClientArt, PixelErase } from './clientArt';
import { browPixels, mouthPixels, type ColorPixel } from './geometry';
import { SMOKE_FRAMES, type MoodEffects } from './moodEffects';

/** Imagen en RGBA, como `ImageData`. */
export interface Bitmap {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

/** Margen a cada lado del sprite para que quepa el humo. */
export const FRAME_PADDING = 24;

/**
 * Cada color de piel y su versión enrojecida, todos de la paleta (GUIA-ARTE §2).
 * El crema `f7dcc0` queda fuera: es también el pelo blanco.
 */
const FLUSH: Record<string, string> = {
  ecb891: 'd38f6a',
  d38f6a: 'b04a34',
  b46a4c: '7a2a20',
  '8a4632': '7a2a20',
  b04a34: '7a2a20',
};

/** Gota de sudor: `o` borde, `a` agua, `b` brillo. */
const DROP = [
  '...o...',
  '..oao..',
  '..oao..',
  '.oaaao.',
  'oabaaao',
  'oabaaao',
  'oaaaaao',
  '.ooooo.',
];
const DROP_COLORS: Record<string, string> = { o: '34485a', a: '7c9cb0', b: 'f7dcc0' };

const SMOKE = { fill: 'f7dcc0', rim: 'a09a92', puffs: 3 };

const inside = ({ x, y }: Point, rect: Rect) =>
  x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;

function colorAt(bitmap: Bitmap, x: number, y: number): string | null {
  const i = (y * bitmap.width + x) * 4;
  if (!bitmap.data[i + 3]) return null;
  return [0, 1, 2].map((c) => bitmap.data[i + c]!.toString(16).padStart(2, '0')).join('');
}

/** Pinta un píxel; fuera de la imagen no hace nada. */
function paint(bitmap: Bitmap, x: number, y: number, color: string): void {
  if (x < 0 || y < 0 || x >= bitmap.width || y >= bitmap.height) return;
  const value = Number.parseInt(color, 16);
  bitmap.data.set([value >> 16, (value >> 8) & 255, value & 255, 255], (y * bitmap.width + x) * 4);
}

/** Recorre los píxeles opacos de un área del sprite y cambia los que diga `replace`. */
function recolor(sprite: Bitmap, area: Rect, replace: (color: string) => string | undefined): void {
  for (let y = area.y; y < area.y + area.height; y++) {
    for (let x = area.x; x < area.x + area.width; x++) {
      if (!inside({ x, y }, { x: 0, y: 0, width: sprite.width, height: sprite.height })) continue;
      const color = colorAt(sprite, x, y);
      const next = color === null ? undefined : replace(color);
      if (next) paint(sprite, x, y, next);
    }
  }
}

function erase(sprite: Bitmap, erasures: PixelErase[] = []): void {
  for (const { area, colors, fill } of erasures) {
    recolor(sprite, area, (color) => (colors.includes(color) ? fill : undefined));
  }
}

/** Cambia cada color de piel una sola vez, aunque dos zonas se solapen. */
function flush(sprite: Bitmap, zones: Rect[]): void {
  const original: Bitmap = { ...sprite, data: sprite.data.slice() };
  for (const zone of zones) {
    for (let y = zone.y; y < Math.min(zone.y + zone.height, sprite.height); y++) {
      for (let x = zone.x; x < Math.min(zone.x + zone.width, sprite.width); x++) {
        const next = FLUSH[colorAt(original, x, y) ?? ''];
        if (next) paint(sprite, x, y, next);
      }
    }
  }
}

function smokePixels(origin: Point & { direction: -1 | 1 }, frame: number): ColorPixel[] {
  const pixels: ColorPixel[] = [];
  for (let puff = 0; puff < SMOKE.puffs; puff++) {
    // Las bocanadas salen escalonadas, se alejan, suben y crecen.
    const age = (frame + (puff * SMOKE_FRAMES) / SMOKE.puffs) % SMOKE_FRAMES;
    const cx = Math.round(origin.x + origin.direction * (2 + age * 1.8));
    const cy = Math.round(origin.y - age * 2);
    const radius = 1.5 + age * 0.55;
    const reach = Math.ceil(radius);
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const distance = Math.hypot(dx, dy);
        if (distance > radius) continue;
        pixels.push({
          x: cx + dx,
          y: cy + dy,
          color: distance > radius - 1 ? SMOKE.rim : SMOKE.fill,
        });
      }
    }
  }
  return pixels;
}

function dropPixels(at: Point, slide: number): ColorPixel[] {
  return DROP.flatMap((row, dy) =>
    [...row].flatMap((key, dx) => {
      const color = DROP_COLORS[key];
      return color ? [{ x: at.x + dx, y: at.y + slide + dy, color }] : [];
    }),
  );
}

/** Une el sprite y los efectos en una sola imagen, todo en la misma rejilla de píxeles. */
export function composeFrame(base: Bitmap, art: ClientArt, effects: MoodEffects): Bitmap {
  const sprite: Bitmap = { width: base.width, height: base.height, data: base.data.slice() };
  if (effects.brows !== 'none') erase(sprite, art.brows?.erase);
  if (effects.mouth !== 'none') erase(sprite, art.mouth?.erase);
  if (effects.flush) flush(sprite, art.skin ?? []);

  const width = base.width + FRAME_PADDING * 2;
  const frame: Bitmap = {
    width,
    height: base.height,
    data: new Uint8ClampedArray(width * base.height * 4),
  };
  for (let y = 0; y < base.height; y++) {
    const row = sprite.data.subarray(y * base.width * 4, (y + 1) * base.width * 4);
    frame.data.set(row, (y * width + FRAME_PADDING) * 4);
  }

  const overlay: ColorPixel[] = [];
  const { brows, mouth, sweatDrop, smokeFrame } = effects;
  if (brows !== 'none') {
    overlay.push(...(art.brows?.lines ?? []).flatMap((line) => browPixels(line, brows)));
  }
  if (mouth !== 'none' && art.mouth) overlay.push(...mouthPixels(art.mouth, mouth));
  if (sweatDrop !== null && art.sweat) overlay.push(...dropPixels(art.sweat, sweatDrop));
  if (smokeFrame !== null) {
    overlay.push(...(art.smoke ?? []).flatMap((ear) => smokePixels(ear, smokeFrame)));
  }
  for (const { x, y, color } of overlay) paint(frame, x + FRAME_PADDING, y, color);

  return frame;
}
