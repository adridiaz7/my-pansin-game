import sharp from 'sharp';
import { beforeAll, describe, expect, it } from 'vitest';
import { COUNTER_TOP, RENDER_SCALE } from '../../src/config';
import { CLIENT_SPRITE } from '../../src/ui/client/clientArt';
import { CLIENT_ART } from '../../src/ui/client/clients';
import { INK_WIDTH, smokePuffs, sweatShape } from '../../src/ui/client/effectShapes';
import { SMOKE_FRAMES, SWEAT_STEPS } from '../../src/ui/client/moodEffects';

const MOODS = ['calm', 'upset', 'angry'] as const;

interface Pixels {
  width: number;
  height: number;
  data: Buffer;
}

const alpha = ({ width, data }: Pixels, x: number, y: number) => data[(y * width + x) * 4 + 3]!;

/** Caja que envuelve lo que no es transparente. */
function bounds(image: Pixels) {
  let [left, top, right, bottom] = [image.width, image.height, 0, 0];
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      if (!alpha(image, x, y)) continue;
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
  }
  return { left, top, right, bottom };
}

describe.each(Object.entries(CLIENT_ART))('%s con sus sprites reales', (_name, art) => {
  const sprites = new Map<string, Pixels>();

  beforeAll(async () => {
    for (const mood of MOODS) {
      const { data, info } = await sharp(`assets/sprites/${art.sprites[mood]}.webp`)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      sprites.set(mood, { width: info.width, height: info.height, data });
    }
  });

  it.each(MOODS)('%s: mide el doble que en el juego y llega hasta abajo', (mood) => {
    const image = sprites.get(mood)!;
    expect([image.width, image.height]).toEqual([
      CLIENT_SPRITE.width * RENDER_SCALE,
      CLIENT_SPRITE.height * RENDER_SCALE,
    ]);
    const box = bounds(image);
    expect(box.top).toBeGreaterThanOrEqual(8);
    expect(box.left).toBeGreaterThanOrEqual(8);
    expect(box.right).toBeLessThan(image.width - 8);
    expect(box.bottom).toBe(image.height - 1);
  });

  it.runIf(art.sprites.happy)('contento: mide lo mismo y llega hasta abajo', async () => {
    const { data, info } = await sharp(`assets/sprites/${art.sprites.happy}.webp`)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    expect([info.width, info.height]).toEqual([
      CLIENT_SPRITE.width * RENDER_SCALE,
      CLIENT_SPRITE.height * RENDER_SCALE,
    ]);
    const box = bounds({ width: info.width, height: info.height, data });
    expect(box.top).toBeGreaterThanOrEqual(6);
    expect(box.bottom).toBe(info.height - 1);
  });

  it('los tres ocupan la misma caja (no salta al cambiar) y son distintos', () => {
    const [calm, upset, angry] = MOODS.map((mood) => sprites.get(mood)!);
    expect(bounds(upset!)).toEqual(bounds(calm!));
    expect(bounds(angry!)).toEqual(bounds(calm!));
    expect(upset!.data.equals(calm!.data)).toBe(false);
    expect(angry!.data.equals(upset!.data)).toBe(false);
  });

  it('las orejas y la gota caen sobre la figura', () => {
    const image = sprites.get('calm')!;
    for (const { x, y } of [...art.smoke!, art.sweat!]) {
      expect(alpha(image, x * RENDER_SCALE, y * RENDER_SCALE)).toBeGreaterThan(0);
    }
  });

  it('ni el humo ni la gota llegan a la barra de reputación', () => {
    const spriteTop = COUNTER_TOP.normal - CLIENT_SPRITE.height;
    const tops: number[] = [];
    for (let frame = 0; frame < SMOKE_FRAMES; frame++) {
      for (const ear of art.smoke!) {
        for (const puff of smokePuffs(ear, frame)) tops.push(puff.y - puff.radius - INK_WIDTH);
      }
    }
    for (let step = 0; step < SWEAT_STEPS; step++) {
      tops.push(...sweatShape(art.sweat!, step).outline.map((p) => p.y - INK_WIDTH));
    }
    expect(spriteTop + Math.min(...tops)).toBeGreaterThanOrEqual(0);
  });
});
