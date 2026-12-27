import { describe, expect, it } from 'vitest';
import { clipIdOf, clipWindow, RECORDED } from './recorded';
import { resolveSound } from './seleccion';
import { findEffect } from './sfx';

const RATE = 1000;
const quiet = (count: number) => Array.from({ length: count }, () => 0.001);

describe('sonidos grabados y por capas', () => {
  it('cada uno se resuelve, y su sustituto existe en el catálogo', () => {
    for (const [name, sound] of Object.entries(RECORDED)) {
      expect(findEffect(name), `${name} pisaría un efecto del juego`).toBeUndefined();
      expect(resolveSound(name)).toMatchObject({ source: { name }, provisional: false });
      if (sound.kind === 'clip' && sound.fallback) {
        expect(findEffect(sound.fallback), name).toBeDefined();
      }
    }
  });

  it('el id de Freesound sale del principio del nombre del archivo', () => {
    expect(clipIdOf('../../assets/audio/sfx/467097__felix-blume__grillos.wav')).toBe('467097');
    expect(clipIdOf('../../assets/audio/sfx/grillos.wav')).toBeUndefined();
  });

  it('salta el silencio del principio e iguala el volumen', () => {
    const samples = Float32Array.from([...quiet(500), 0.25, -0.5, 0.1, ...quiet(100)]);
    const window = clipWindow(samples, RATE, 0.6);
    // Un pelo antes del golpe, para no comerse el ataque.
    expect(window.startS).toBeGreaterThan(0.48);
    expect(window.startS).toBeLessThanOrEqual(0.5);
    expect(window.gain).toBeCloseTo(0.6 / 0.5);
  });

  it('el volumen sale de lo que se va a oír, no de un golpe que queda fuera', () => {
    const samples = Float32Array.from([0.2, ...quiet(2000), 0.8]);
    expect(clipWindow(samples, RATE, 0.4, 1).gain).toBeCloseTo(2);
    expect(clipWindow(samples, RATE, 0.4).gain).toBeCloseTo(0.5);
  });

  it('puede saltarse lo que lleva delante', () => {
    const samples = Float32Array.from([0.3, ...quiet(499), 0.5, ...quiet(100)]);
    expect(clipWindow(samples, RATE, 0.6, 1, 0.2).startS).toBeCloseTo(0.49);
  });

  it('una grabación muda no se amplifica', () => {
    expect(clipWindow(new Float32Array(100), RATE, 0.5)).toEqual({ startS: 0, gain: 0 });
  });
});
