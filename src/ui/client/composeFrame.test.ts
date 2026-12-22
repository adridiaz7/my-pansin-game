import { describe, expect, it } from 'vitest';
import type { ClientArt } from './clientArt';
import { composeFrame, FRAME_PADDING, type Bitmap } from './composeFrame';
import type { MoodEffects } from './moodEffects';

const SKIN = 'ecb891';
const HAIR = 'a09a92';

const none: MoodEffects = {
  offsetX: 0,
  offsetY: 0,
  brows: 'none',
  mouth: 'none',
  flush: false,
  sweatDrop: null,
  smokeFrame: null,
};

const rgba = (hex: string) => [...[0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)), 255];

/** Sprite liso de 40×40. */
function sprite(color: string): Bitmap {
  const data = new Uint8ClampedArray(40 * 40 * 4);
  for (let i = 0; i < data.length; i += 4) data.set(rgba(color), i);
  return { width: 40, height: 40, data };
}

/** Color en coordenadas del sprite; null si es transparente. */
function colorAt(frame: Bitmap, x: number, y: number): string | null {
  const i = (y * frame.width + x + FRAME_PADDING) * 4;
  if (!frame.data[i + 3]) return null;
  return [...frame.data.slice(i, i + 3)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

const count = (frame: Bitmap) => frame.data.filter((v, i) => i % 4 === 3 && v > 0).length;

describe('composeFrame', () => {
  it('sin efectos copia el sprite, dejando margen a los lados', () => {
    const frame = composeFrame(sprite(SKIN), { texture: 't' }, none);
    expect(frame.width).toBe(40 + FRAME_PADDING * 2);
    expect(colorAt(frame, 0, 0)).toBe(SKIN);
    expect(colorAt(frame, -1, 0)).toBeNull();
    expect(count(frame)).toBe(1600);
  });

  it('enrojece la piel solo dentro de su zona y no toca el pelo', () => {
    const art: ClientArt = { texture: 't', skin: [{ x: 0, y: 0, width: 10, height: 10 }] };
    const base = sprite(SKIN);
    base.data.set(rgba(HAIR), 0);
    // El crema es a la vez brillo de piel y pelo blanco: no se toca.
    base.data.set(rgba('f7dcc0'), 4);
    const frame = composeFrame(base, art, { ...none, flush: true });
    expect(colorAt(frame, 5, 5)).toBe('d38f6a');
    expect(colorAt(frame, 0, 0)).toBe(HAIR);
    expect(colorAt(frame, 1, 0)).toBe('f7dcc0');
    expect(colorAt(frame, 10, 5)).toBe(SKIN);
  });

  it('borra las cejas originales solo cuando dibuja las nuevas', () => {
    const erase = [{ area: { x: 0, y: 30, width: 5, height: 5 }, colors: [HAIR], fill: SKIN }];
    const art: ClientArt = {
      texture: 't',
      brows: { lines: [{ outerX: 15, innerX: 25, y: 20 }], erase },
    };
    expect(colorAt(composeFrame(sprite(HAIR), art, none), 2, 32)).toBe(HAIR);
    const frame = composeFrame(sprite(HAIR), art, { ...none, brows: 'frown' });
    expect(colorAt(frame, 2, 32)).toBe(SKIN);
    expect(colorAt(frame, 25, 20)).toBe('24150f');
  });

  it('un cliente sin datos para un efecto simplemente no lo muestra', () => {
    const all: MoodEffects = {
      ...none,
      brows: 'furious',
      mouth: 'shout',
      flush: true,
      sweatDrop: 0,
      smokeFrame: 0,
    };
    const frame = composeFrame(sprite(SKIN), { texture: 't' }, all);
    expect(frame.data).toEqual(composeFrame(sprite(SKIN), { texture: 't' }, none).data);
  });

  it('dibuja la gota y el humo, también fuera del sprite', () => {
    const art: ClientArt = {
      texture: 't',
      sweat: { x: 10, y: 10 },
      smoke: [{ x: 0, y: 30, direction: -1 }],
    };
    const sweating = composeFrame(sprite(SKIN), art, { ...none, sweatDrop: 0 });
    expect(sweating.data).not.toEqual(composeFrame(sprite(SKIN), art, none).data);
    const smoking = composeFrame(sprite(SKIN), art, { ...none, smokeFrame: 0 });
    expect(count(smoking)).toBeGreaterThan(1600);
  });

  it('funciona con un `ImageData`, cuyo tamaño está en el prototipo y no se copia al esparcirlo', () => {
    const plain = sprite(SKIN);
    const likeImageData: Bitmap = Object.create(
      { width: plain.width, height: plain.height },
      { data: { value: plain.data, enumerable: true } },
    );
    const art: ClientArt = { texture: 't', skin: [{ x: 0, y: 0, width: 10, height: 10 }] };
    const frame = composeFrame(likeImageData, art, { ...none, flush: true });
    expect(colorAt(frame, 5, 5)).toBe('d38f6a');
  });
});
