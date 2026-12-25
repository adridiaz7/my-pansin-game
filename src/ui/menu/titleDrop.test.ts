import { describe, expect, it } from 'vitest';
import { findEffect } from '../../audio/sfx';
import { TITLE_DROP } from '../../config';
import { NAIL, PLANKS } from './menuLayout';
import { plankPoint, titleDropFrame, titleReadyMs, titleSounds } from './titleDrop';

const { at, fallMs } = TITLE_DROP;
const frame = (ms: number) => titleDropFrame(ms, 3);
const LAND = {
  pansin: at.pansin + fallMs,
  bakery: at.bakery + fallMs,
  shitty: at.shitty + fallMs,
};
const rested = () => frame(titleReadyMs(3) + 10_000);

describe('el orden y el chiste', () => {
  it('cae PANSIN’S, luego BAKERY y deja el hueco en medio', () => {
    expect(frame(at.pansin - 1).planks.pansin).toBeNull();
    expect(frame(at.pansin + 1).planks.bakery).toBeNull();
    const two = frame(at.flush - 1).planks;
    expect(two.shitty).toBeNull();
    const gap =
      two.bakery!.y - PLANKS.bakery.height / 2 - (two.pansin!.y + PLANKS.pansin.height / 2);
    expect(gap).toBeGreaterThanOrEqual(PLANKS.shitty.height);
  });

  it('entre el golpe de BAKERY y la cisterna hay un segundo de silencio', () => {
    expect(at.flush - LAND.bakery).toBeGreaterThanOrEqual(1000);
    expect(titleSounds(LAND.bakery, at.flush - 1, 3)).toEqual([]);
  });

  it('SHITTY llega con la cisterna por delante y un pedo en lugar de un golpe', () => {
    expect(at.shitty).toBeGreaterThan(at.flush);
    expect(titleSounds(at.flush - 1, at.flush, 3)).toEqual(['banoPansin']);
    expect(titleSounds(LAND.shitty - 1, LAND.shitty, 3)).toEqual(['pedoSismico']);
    expect(titleSounds(LAND.pansin - 1, LAND.pansin, 3)).toEqual(['portazo']);
    expect(titleSounds(LAND.bakery - 1, LAND.bakery, 3)).toEqual(['portazo']);
  });

  it('entra torcido y aplasta a los otros dos', () => {
    expect(Math.abs(frame(at.shitty + 60).planks.shitty!.angle)).toBeGreaterThan(8);
    const before = frame(at.flush).planks;
    const after = rested().planks;
    expect(after.pansin!.y).toBeLessThan(before.pansin!.y);
    expect(after.bakery!.y).toBeGreaterThan(before.bakery!.y);
    expect(after.pansin!.angle).not.toBe(0);
    expect(after.bakery!.angle).not.toBe(0);
    expect(frame(LAND.shitty + 20).planks.bakery!.scaleY).toBeLessThan(1);
  });

  it('se queda colgando del clavo y se balancea un poco, cada vez menos', () => {
    const nailAt = (ms: number) => plankPoint(frame(ms).planks.shitty!, NAIL.local);
    for (const ms of [LAND.shitty, LAND.shitty + 300, LAND.shitty + 9000]) {
      expect(nailAt(ms).x).toBeCloseTo(NAIL.x, 5);
      expect(nailAt(ms).y).toBeCloseTo(NAIL.y, 5);
    }
    const spread = (from: number) => {
      const angles = Array.from({ length: 200 }, (_, i) => {
        return frame(from + i * 16).planks.shitty!.angle;
      });
      return Math.max(...angles) - Math.min(...angles);
    };
    expect(spread(LAND.shitty)).toBeGreaterThan(spread(LAND.shitty + 8000));
    // En reposo, apenas se mueve, pero se mueve.
    expect(spread(LAND.shitty + 8000)).toBeGreaterThan(0.5);
    expect(spread(LAND.shitty + 8000)).toBeLessThan(5);
  });
});

describe('el peso', () => {
  it('cae cada vez más deprisa y rebota', () => {
    const y = (ms: number) => frame(ms).planks.pansin!.y;
    const step = fallMs / 4;
    const first = y(at.pansin + step) - y(at.pansin);
    const last = y(LAND.pansin - 1) - y(LAND.pansin - 1 - step);
    expect(last).toBeGreaterThan(first * 3);
    expect(y(LAND.pansin + TITLE_DROP.bounceMs / 2)).toBeLessThan(y(LAND.pansin) - 10);
  });

  it('cada golpe levanta polvo y sacude la pantalla, poco rato', () => {
    for (const [plank, land] of Object.entries(LAND)) {
      expect(frame(land + 40).dust.map((cloud) => cloud.plank)).toContain(plank);
      const { x, y } = frame(land + 40).shake;
      expect(Math.abs(x) + Math.abs(y)).toBeGreaterThan(0);
      expect(frame(land + TITLE_DROP.shakeMs).shake).toEqual({ x: 0, y: 0 });
    }
    expect(frame(LAND.pansin - 1).shake).toEqual({ x: 0, y: 0 });
  });
});

describe('los carteles', () => {
  it('caen seguidos después del título, con un toc cada uno', () => {
    const { signStepMs, signFallMs } = TITLE_DROP;
    expect(at.signs).toBeGreaterThan(LAND.shitty);
    expect(frame(at.signs - 1).signs).toEqual([null, null, null]);
    expect(frame(at.signs + signStepMs + 1).signs.map((dy) => dy !== null)).toEqual([
      true,
      true,
      false,
    ]);
    const lands = [0, 1, 2].map((i) => at.signs + i * signStepMs + signFallMs);
    expect(lands.flatMap((ms) => titleSounds(ms - 1, ms, 3))).toEqual([
      'encajar',
      'encajar',
      'encajar',
    ]);
    expect(titleDropFrame(titleReadyMs(4), 4).signs).toEqual([0, 0, 0, 0]);
    expect(titleReadyMs(4)).toBeGreaterThan(titleReadyMs(3));
  });

  it('todo sale del catálogo y no depende de cuántos tramos se pida', () => {
    const end = titleReadyMs(4);
    const whole = titleSounds(-1, end, 4);
    for (const name of whole) expect(findEffect(name), name).toBeDefined();
    const pieces: string[] = [];
    for (let ms = -1; ms < end; ms += 53) pieces.push(...titleSounds(ms, ms + 53, 4));
    expect(pieces).toEqual(whole);
  });
});
