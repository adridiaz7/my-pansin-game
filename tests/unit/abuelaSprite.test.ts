import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { beforeAll, describe, expect, it } from 'vitest';
import { COUNTER_TOP, REPUTATION_BAR } from '../../src/config';
import type { MoodState } from '../../src/core/patience';
import type { ClientArt } from '../../src/ui/client/clientArt';
import { abuela } from '../../src/ui/client/clients/abuela';
import { composeFrame, FRAME_PADDING, type Bitmap } from '../../src/ui/client/composeFrame';
import { moodEffects, type MoodEffects } from '../../src/ui/client/moodEffects';

const MOODS: MoodState[] = ['calm', 'upset', 'angry'];
/** Varios segundos de cada estado: pasan todos los fotogramas de cada efecto. */
const TIMES = Array.from({ length: 300 }, (_, i) => i * 23);
/** Tonos de la toquilla. */
const SHAWL = ['34485a', '547088', '7c9cb0'];
/** Filas vacías que se añaden encima para detectar lo que se saldría por arriba. */
const HEADROOM = 40;

/** La paleta cálida se lee de su única fuente, la herramienta de pixelado. */
function readPalette(): Set<string> {
  const source = readFileSync('tools/pixelate.mjs', 'utf8');
  const block = /calida: \[([\s\S]*?)\]/.exec(source)![1]!;
  return new Set([...block.matchAll(/#([0-9a-f]{6})/g)].map((match) => match[1]!));
}

const hex = ({ data }: Bitmap, i: number) =>
  data[i + 3]
    ? [...data.slice(i, i + 3)].map((v) => v.toString(16).padStart(2, '0')).join('')
    : null;

/** Todos los dibujos distintos que puede mostrar un estado. */
function drawings(mood: MoodState): MoodEffects[] {
  const unique = new Map<string, MoodEffects>();
  for (const time of TIMES) {
    const effects = moodEffects(mood, time);
    const { brows, mouth, flush, sweatDrop, smokeFrame } = effects;
    unique.set([brows, mouth, flush, sweatDrop, smokeFrame].join(), effects);
  }
  return [...unique.values()];
}

/** La misma ficha, con todo desplazado hacia abajo. */
function lower(art: ClientArt, by: number): ClientArt {
  const point = <T extends { y: number }>(p: T): T => ({ ...p, y: p.y + by });
  const erase = (list = art.brows?.erase ?? []) =>
    list.map((item) => ({ ...item, area: point(item.area) }));
  return {
    texture: art.texture,
    skin: art.skin?.map(point),
    brows: art.brows && { lines: art.brows.lines.map(point), erase: erase() },
    mouth: art.mouth && { ...point(art.mouth), erase: erase(art.mouth.erase) },
    sweat: art.sweat && point(art.sweat),
    smoke: art.smoke?.map(point),
  };
}

describe('la abuela con su sprite real', () => {
  const palette = readPalette();
  let sprite: Bitmap;

  beforeAll(async () => {
    const { data, info } = await sharp('assets/sprites/abuela_cola.png')
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    sprite = { width: info.width, height: info.height, data: new Uint8ClampedArray(data) };
  });

  it.each(MOODS)('%s: solo usa colores de la paleta', (mood) => {
    expect(palette.size).toBeGreaterThan(20);
    for (const effects of drawings(mood)) {
      const frame = composeFrame(sprite, abuela, effects);
      const strangers = new Set<string>();
      for (let i = 0; i < frame.data.length; i += 4) {
        const color = hex(frame, i);
        if (color && !palette.has(color)) strangers.add(color);
      }
      expect([...strangers]).toEqual([]);
    }
  });

  it.each(MOODS)('%s: la toquilla no cambia de color', (mood) => {
    for (const effects of drawings(mood)) {
      const frame = composeFrame(sprite, abuela, effects);
      let checked = 0;
      const changed: string[] = [];
      for (let y = 0; y < sprite.height; y++) {
        for (let x = 0; x < sprite.width; x++) {
          const original = hex(sprite, (y * sprite.width + x) * 4);
          if (!original || !SHAWL.includes(original)) continue;
          checked++;
          const now = hex(frame, (y * frame.width + x + FRAME_PADDING) * 4);
          if (now !== original) changed.push(`${x},${y} ${original}->${now}`);
        }
      }
      expect(checked).toBeGreaterThan(500);
      expect(changed).toEqual([]);
    }
  });

  it.each(MOODS)('%s: ningún efecto llega a la barra de reputación', (mood) => {
    const height = sprite.height + HEADROOM;
    const data = new Uint8ClampedArray(sprite.width * height * 4);
    data.set(sprite.data, HEADROOM * sprite.width * 4);
    const tall: Bitmap = { width: sprite.width, height, data };
    const art = lower(abuela, HEADROOM);
    const plain = composeFrame(tall, art, moodEffects('calm', 0));
    const spriteTop = COUNTER_TOP.normal - sprite.height;

    for (const effects of drawings(mood)) {
      const frame = composeFrame(tall, art, effects);
      let highest = height;
      for (let i = 0; i < frame.data.length; i += 4) {
        if (hex(frame, i) !== hex(plain, i)) {
          highest = Math.min(highest, Math.floor(i / 4 / frame.width));
        }
      }
      // Sin cambios no hay nada que comprobar (el estado tranquilo).
      if (highest === height) continue;
      const screenY = spriteTop + effects.offsetY + highest - HEADROOM;
      expect(screenY).toBeGreaterThanOrEqual(REPUTATION_BAR.y + REPUTATION_BAR.height);
    }
  });
});
