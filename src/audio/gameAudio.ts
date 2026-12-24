/**
 * El audio del juego: lo que la presentación pide por nombre. No toca el navegador; de sonar se
 * encarga el `AudioBackend` que se le inyecta (el real o el mudo).
 */
import { AUDIO } from '../config';
import type { Rng } from '../core/rng';
import type { Storage } from '../platform/storage';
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
  stopAll(): void;
}

export interface GameAudio {
  /** Nunca lanza: un nombre sin efecto solo avisa. */
  play(name: string, delayMs?: number): void;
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
  const unknown = new Set<string>();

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
    },
    unlock() {
      unlocked = true;
      backend.resume();
    },
  };
}

/** No suena: apunta lo que le piden. Para los tests. */
export function createSilentBackend() {
  const backend = {
    played: [] as PlayedSound[],
    resumes: 0,
    stops: 0,
    resume: () => void backend.resumes++,
    play: (sound: PlayedSound) => void backend.played.push(sound),
    stopAll: () => void backend.stops++,
  };
  return backend;
}
