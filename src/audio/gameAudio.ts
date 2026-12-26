/**
 * El audio del juego: lo que la presentación pide por nombre. No toca el navegador; de sonar se
 * encarga el `AudioBackend` que se le inyecta (el real o el mudo).
 */
import { AUDIO } from '../config';
import type { Rng } from '../core/rng';
import type { Storage } from '../platform/storage';
import type { LayeredSound } from './layers';
import type { RecordedSound } from './recorded';
import { resolveSound, type SoundSource } from './seleccion';
import { pitchVariation } from './sfx';

export interface PlayedSound {
  readonly source: SoundSource;
  /** Velocidad de reproducción: la variación de tono. */
  readonly rate: number;
  readonly delayMs: number;
}

export interface AudioBackend {
  /** Los navegadores lo tienen suspendido hasta que el usuario hace algo. */
  resume(): void;
  play(sound: PlayedSound): void;
  /** Va preparando un sonido grabado o por capas. */
  load(name: string, sound: RecordedSound): void;
  /** Corta los efectos y las voces. */
  stopAll(): void;
  /** Va calculando una frase para que esté lista al pedirla. */
  prepareSpeech(key: string, sound: LayeredSound): void;
  say(key: string): void;
  hush(): void;
  /** Pone o reanuda un tema; `null` lo apaga. */
  playMusic(title: string | null): void;
  pauseMusic(): void;
}

export interface GameAudio {
  /** Nunca lanza: un nombre sin efecto solo avisa. */
  play(name: string, delayMs?: number): void;
  /** Prepara los grabados y los hechos por capas; los de ZzFX no lo necesitan. */
  load(names: readonly string[]): void;
  /** Corta lo que esté sonando, menos la música: al saltarse una escena. */
  cut(): void;
  /** Prepara lo que dirá alguien. `undefined` (una voz sin conectar) no hace nada. */
  prepareSpeech(key: string, sound: LayeredSound | undefined): void;
  /** Dice algo ya preparado, callando a quien hablara. */
  say(key: string): void;
  hush(): void;
  /** El tema que debe sonar, o `null`. En silencio o en pausa se recuerda y vuelve al quitarlos. */
  music(title: string | null): void;
  /** Con la pestaña oculta o el móvil en vertical. */
  setPaused(paused: boolean): void;
  readonly muted: boolean;
  toggleMuted(): void;
  /** Se llama con cada gesto del usuario. Antes del primero no suena nada. */
  unlock(): void;
}

/** Aparte de la partida: el silencio es del navegador, no de una semana de juego. */
export const MUTE_KEY = 'pansin.audio.muted';

export interface GameAudioDeps {
  backend: AudioBackend;
  storage: Storage;
  /** Propio del audio: así sonar no altera las secuencias de la partida. */
  rng: Rng;
  warn?(message: string): void;
}

export function createGameAudio({ backend, storage, rng, warn }: GameAudioDeps): GameAudio {
  let muted = storage.get(MUTE_KEY) === '1';
  let unlocked = false;
  let paused = false;
  let track: string | null = null;
  const unknown = new Set<string>();
  const prepared = new Set<string>();

  /** Deja la música como toca según el silencio, la pausa y el gesto. */
  function syncMusic(): void {
    if (muted || paused || !unlocked) backend.pauseMusic();
    else backend.playMusic(track);
  }

  return {
    play(name, delayMs = 0) {
      const resolved = resolveSound(name);
      if (!resolved) {
        if (!unknown.has(name)) warn?.(`No hay ningún efecto de sonido llamado "${name}"`);
        unknown.add(name);
        return;
      }
      // Sin el gesto, el navegador los guardaría y saldrían todos de golpe.
      if (muted || !unlocked) return;
      const rate = AUDIO.repetitive.includes(name) ? pitchVariation(rng) : 1;
      try {
        backend.play({ source: resolved.source, rate, delayMs });
      } catch (error) {
        warn?.(`El sonido "${name}" no se ha podido reproducir: ${String(error)}`);
      }
    },
    load(names) {
      for (const name of names) {
        const source = resolveSound(name)?.source;
        if (source?.kind === 'recorded') backend.load(name, source.sound);
      }
    },
    cut() {
      backend.stopAll();
    },
    prepareSpeech(key, sound) {
      if (!sound) return;
      prepared.add(key);
      backend.prepareSpeech(key, sound);
    },
    say(key) {
      if (muted || !unlocked || !prepared.has(key)) return;
      backend.say(key);
    },
    hush() {
      backend.hush();
    },
    music(title) {
      if (title === track) return;
      track = title;
      syncMusic();
    },
    setPaused(value) {
      if (value === paused) return;
      paused = value;
      syncMusic();
    },
    get muted() {
      return muted;
    },
    toggleMuted() {
      muted = !muted;
      if (muted) {
        storage.set(MUTE_KEY, '1');
        backend.stopAll();
      } else {
        storage.remove(MUTE_KEY);
      }
      syncMusic();
    },
    unlock() {
      const first = !unlocked;
      unlocked = true;
      backend.resume();
      if (first) syncMusic();
    },
  };
}

/** No suena: apunta lo que le piden. Para los tests. */
export function createSilentBackend() {
  const backend = {
    played: [] as PlayedSound[],
    resumes: 0,
    stops: 0,
    loaded: [] as string[],
    prepared: [] as string[],
    said: [] as string[],
    hushes: 0,
    /** El tema que suena ahora mismo; `null`, ninguno o en pausa. */
    playing: null as string | null,
    resume: () => void backend.resumes++,
    play: (sound: PlayedSound) => void backend.played.push(sound),
    load: (name: string) => void backend.loaded.push(name),
    stopAll: () => void backend.stops++,
    prepareSpeech: (key: string) => void backend.prepared.push(key),
    say: (key: string) => void backend.said.push(key),
    hush: () => void backend.hushes++,
    playMusic: (title: string | null) => void (backend.playing = title),
    pauseMusic: () => void (backend.playing = null),
  };
  return backend;
}
