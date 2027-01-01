import { describe, expect, it, vi } from 'vitest';
import { AUDIO } from '../config';
import { createRng } from '../core/rng';
import { createMemoryStorage } from '../platform/storage';
import { createGameAudio, createSilentBackend, MUTE_KEY } from './gameAudio';
import { BOSS_MUSIC, DUEL_MUSIC, MUSIC_GAIN, SHOP_MUSIC } from './music';
import { PITCH_VARIATION } from './sfx';
import { speechSound } from './speech';

function setup(storage = createMemoryStorage()) {
  const backend = createSilentBackend();
  const warn = vi.fn();
  const audio = createGameAudio({ backend, storage, rng: createRng('prueba'), warn });
  return { audio, backend, warn, storage };
}

const ids = (backend: ReturnType<typeof createSilentBackend>) =>
  backend.played.map(({ source }) => (source.kind === 'zzfx' ? source.variant.id : source.name));

describe('audio del juego', () => {
  it('no suena nada antes del primer gesto, y el gesto reanuda el audio', () => {
    const { audio, backend } = setup();
    audio.play('acierto');
    expect(backend.played).toEqual([]);
    audio.unlock();
    expect(backend.resumes).toBe(1);
    audio.play('acierto', 150);
    expect(ids(backend)).toEqual(['acierto']);
    expect(backend.played[0]!.delayMs).toBe(150);
  });

  it('con prisa acelera la música una sola vez, aunque se lo pidan en cada fotograma', () => {
    const { audio, backend } = setup();
    for (const on of [false, true, true, true, false, false]) audio.hurry(on);
    expect(backend.hurries).toEqual([true, false]);
  });

  it('la música sube y baja cuando se le pide, y cada tema empieza a su volumen', () => {
    const { audio, backend } = setup();
    audio.music('Cattails');
    for (const level of [1, 1.3, 1.3, 0.6]) audio.swell(level);
    expect(backend.swells).toEqual([1.3, 0.6]);
    audio.music('Cattails');
    expect(backend.swells).toEqual([1.3, 0.6]);
    audio.music('Otro');
    expect(backend.swells).toEqual([1.3, 0.6, 1]);
  });

  it('un nombre sin efecto avisa una sola vez y no lanza', () => {
    const { audio, backend, warn } = setup();
    audio.unlock();
    expect(() => audio.play('inventado')).not.toThrow();
    audio.play('inventado');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toContain('inventado');
    expect(backend.played).toEqual([]);
  });

  it('prepara solo los grabados, y suenan por su nombre con su sustituto a mano', () => {
    const { audio, backend } = setup();
    audio.load(['intro.pedo', 'apagon', 'inventado']);
    expect(backend.loaded).toEqual(['intro.pedo']);
    audio.unlock();
    audio.play('intro.pedo');
    expect(backend.played[0]!.source).toMatchObject({
      kind: 'recorded',
      name: 'intro.pedo',
      fallback: { id: expect.stringMatching(/^pedoSismico-/) as string },
    });
  });

  it('cada sonido lleva su papel: las escenas por su nombre, y las acciones las dice quien juega', () => {
    const { audio, backend } = setup();
    audio.unlock();
    audio.play('intro.pedo');
    audio.play('moneda');
    audio.play('corte', 0, 'action');
    expect(backend.played.map(({ role }) => role)).toEqual(['scene', 'event', 'action']);
    audio.focus(true);
    expect(backend.focused).toBe(true);
  });

  it('prepara también los elegidos de dibujos animados', () => {
    const { audio, backend } = setup();
    audio.load(['tocarBoton', 'apagon']);
    expect(backend.loaded).toEqual(['tocarBoton']);
  });

  it('cortar calla los efectos sin quitar la música', () => {
    const { audio, backend } = setup();
    audio.unlock();
    audio.music('Cattails');
    audio.cut();
    expect(backend.stops).toBe(1);
    expect(backend.playing).toBe('Cattails');
  });

  it('en silencio no suena nada y se corta lo que había', () => {
    const { audio, backend } = setup();
    audio.unlock();
    audio.toggleMuted();
    expect(audio.muted).toBe(true);
    expect(backend.stops).toBe(1);
    audio.play('acierto');
    expect(backend.played).toEqual([]);
    audio.toggleMuted();
    audio.play('acierto');
    expect(backend.played).toHaveLength(1);
  });

  it('la música espera al gesto, y vuelve al quitar el silencio o la pausa', () => {
    const { audio, backend } = setup();
    audio.music('Cattails');
    expect(backend.playing).toBeNull();
    audio.unlock();
    expect(backend.playing).toBe('Cattails');
    audio.toggleMuted();
    expect(backend.playing).toBeNull();
    audio.setPaused(true);
    audio.toggleMuted();
    expect(backend.playing).toBeNull();
    audio.setPaused(false);
    expect(backend.playing).toBe('Cattails');
    audio.music(null);
    expect(backend.playing).toBeNull();
  });

  it('un sonido mantenido sigue hasta que se le para, y ni la pausa ni el silencio lo dejan colgado', () => {
    const { audio, backend } = setup();
    audio.hold('llenar').setRate(2);
    expect(backend.held).toEqual([]);
    audio.unlock();
    const pouring = audio.hold('llenar');
    pouring.setRate(1.4);
    expect(backend.held).toMatchObject([{ rate: 1.4 }]);
    pouring.stop();
    pouring.stop();
    expect(backend.held).toEqual([]);
    for (const silence of [
      () => audio.setPaused(true),
      () => audio.toggleMuted(),
      () => audio.cut(),
    ]) {
      const { stop } = audio.hold('llenar');
      expect(backend.held).toHaveLength(1);
      silence();
      expect(backend.held).toEqual([]);
      stop();
      audio.setPaused(false);
      if (audio.muted) audio.toggleMuted();
    }
  });

  it('los volúmenes de la música son de temas que existen', () => {
    // Un título mal escrito no fallaría: solo sonaría demasiado fuerte.
    for (const title of Object.keys(MUSIC_GAIN)) {
      expect([...Object.values(BOSS_MUSIC), DUEL_MUSIC, SHOP_MUSIC]).toContain(title);
      expect(MUSIC_GAIN[title]).toBeLessThanOrEqual(1);
    }
  });

  it('solo dice lo que se ha preparado, y nada en silencio', () => {
    const { audio, backend } = setup();
    audio.unlock();
    audio.prepareSpeech('hola', speechSound('pirata', 'Qué más da.', 'tranquilo').sound);
    audio.prepareSpeech('sin voz', undefined);
    audio.say('hola');
    audio.say('sin voz');
    audio.toggleMuted();
    audio.say('hola');
    expect(backend.prepared).toEqual(['hola']);
    expect(backend.said).toEqual(['hola']);
  });

  it('el silencio se recuerda con su propia clave', () => {
    const { audio, storage } = setup();
    audio.toggleMuted();
    expect(storage.get(MUTE_KEY)).toBe('1');
    expect(MUTE_KEY).not.toBe('pansin.save');
    expect(setup(storage).audio.muted).toBe(true);
    audio.toggleMuted();
    expect(setup(storage).audio.muted).toBe(false);
  });

  it('solo los sonidos repetitivos varían de tono, y con su semilla', () => {
    const rates = () => {
      const { audio, backend } = setup();
      audio.unlock();
      for (let i = 0; i < 20; i++) audio.play(AUDIO.repetitive[0]!);
      audio.play('acierto');
      return backend.played.map(({ rate }) => rate);
    };
    const first = rates();
    expect(first.at(-1)).toBe(1);
    expect(new Set(first.slice(0, -1)).size).toBeGreaterThan(1);
    for (const rate of first) expect(Math.abs(rate - 1)).toBeLessThanOrEqual(PITCH_VARIATION);
    expect(rates()).toEqual(first);
  });

  it('un fallo al reproducir no rompe el juego', () => {
    const backend = createSilentBackend();
    backend.play = () => {
      throw new Error('sin audio');
    };
    const warn = vi.fn();
    const audio = createGameAudio({
      backend,
      storage: createMemoryStorage(),
      rng: createRng(1),
      warn,
    });
    audio.unlock();
    expect(() => audio.play('acierto')).not.toThrow();
    expect(warn).toHaveBeenCalled();
  });
});
