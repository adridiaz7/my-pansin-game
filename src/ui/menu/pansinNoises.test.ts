import { describe, expect, it } from 'vitest';
import { resolveSound } from '../../audio/seleccion';
import { MENU } from '../../config';
import { createRng } from '../../core/rng';
import { createPansinNoises } from './pansinNoises';

const run = (seed: string, ms: number) => {
  const noises = createPansinNoises(createRng(seed));
  const heard: { at: number; sound: string }[] = [];
  for (let at = 16; at <= ms; at += 16) {
    const sound = noises.advance(16);
    if (sound) heard.push({ at, sound });
  }
  return heard;
};

describe('los ruidos de Pansin en el menú', () => {
  it('suenan espaciados, dentro de los huecos configurados', () => {
    const heard = run('menu', 120_000);
    expect(heard.length).toBeGreaterThan(8);
    expect(heard[0]!.at).toBeGreaterThanOrEqual(MENU.noise.firstMs[0]);
    heard.slice(1).forEach(({ at }, i) => {
      const gap = at - heard[i]!.at;
      expect(gap).toBeGreaterThanOrEqual(MENU.noise.gapMs[0] - 16);
      expect(gap).toBeLessThanOrEqual(MENU.noise.gapMs[1] + 16);
    });
    for (const { sound } of heard) expect(resolveSound(sound), sound).toBeDefined();
  });

  it('con la misma semilla, los mismos; con otra, otros', () => {
    expect(run('a', 60_000)).toEqual(run('a', 60_000));
    expect(run('a', 60_000)).not.toEqual(run('b', 60_000));
  });

  it('al sonar se encoge y tiembla un momento, con su palabra, y luego se calma', () => {
    const noises = createPansinNoises(createRng('menu'));
    expect(noises.frame()).toEqual({ hunch: 0, shake: 0, words: [] });
    while (!noises.advance(16));
    noises.advance(MENU.noise.lastsMs / 2);
    const during = noises.frame();
    expect(during.hunch).toBeGreaterThan(0.5);
    expect(during.words).toHaveLength(1);
    noises.advance(MENU.noise.lastsMs);
    expect(noises.frame()).toEqual({ hunch: 0, shake: 0, words: [] });
  });
});
