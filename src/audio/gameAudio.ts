/**
 * El audio del juego: lo que la presentación pide por nombre. No toca el navegador; de sonar se
 * encarga el `AudioBackend` que se le inyecta (el real o el mudo).
 */
import { AUDIO } from '../config';
import type { Rng } from '../core/rng';
import type { Storage } from '../platform/storage';
import type { LayeredSound } from './layers';
import type { RecordedSound } from './recorded';
import { roleOf, type SoundRole } from './mix';
import { resolveSound, type SoundSource } from './seleccion';
import { pitchVariation } from './sfx';

export interface PlayedSound {
  readonly source: SoundSource;
  /** Velocidad de reproducción: la variación de tono. */
  readonly rate: number;
  readonly delayMs: number;
  /** Para qué sirve: decide su volumen. */
  readonly role: SoundRole;
}

/** Un sonido que sigue hasta que se le para. */
export interface HeldSound {
  /** Más de 1, más agudo y más rápido. */
  setRate(rate: number): void;
  stop(): void;
}

export interface AudioBackend {
  /** Los navegadores lo tienen suspendido hasta que el usuario hace algo. */
  resume(): void;
  play(sound: PlayedSound): void;
  /** Lo repite sin cortes hasta que se pare. Siempre es una acción. */
  hold(source: SoundSource): HeldSound;
  /** Va preparando un sonido grabado o por capas. */
  load(name: string, sound: RecordedSound): void;
  /** Corta los efectos y las voces. */
  stopAll(): void;
  /** Va calculando una frase para que esté lista al pedirla. */
  prepareSpeech(key: string, sound: LayeredSound): void;
  /** `onStart`: empieza a oírse; si aún se estaba calculando, tarda. */
  say(key: string, onStart?: () => void): void;
  hush(): void;
  /** Pone o reanuda un tema; `null` lo apaga. */
  playMusic(title: string | null): void;
  pauseMusic(): void;
  /** Acelera el tema que suene, o lo devuelve a su ritmo. */
  hurryMusic(on: boolean): void;
  /** Multiplica el volumen de la música. Con 0 se corta en seco. */
  swellMusic(level: number): void;
  /** Con un microjuego en marcha, las voces y la música se apartan. */
  focus(on: boolean): void;
}

export interface GameAudio {
  /** Nunca lanza: un nombre sin efecto solo avisa. */
  play(name: string, delayMs?: number, role?: SoundRole): void;
  /** Suena sin parar hasta `stop`; al pausar el juego se corta y no vuelve. */
  hold(name: string): HeldSound;
  /** Prepara los grabados y los hechos por capas; los de ZzFX no lo necesitan. */
  load(names: readonly string[]): void;
  /** Corta lo que esté sonando, menos la música: al saltarse una escena. */
  cut(): void;
  /** Prepara lo que dirá alguien. `undefined` (una voz sin conectar) no hace nada. */
  prepareSpeech(key: string, sound: LayeredSound | undefined): void;
  /**
   * Dice algo ya preparado, callando a quien hablara. `onStart`: empieza a oírse. Sin sonido se avisa en
   * el acto, para que la boca se mueva igual.
   */
  say(key: string, onStart?: () => void): void;
  hush(): void;
  /** Se está jugando un microjuego: que se oiga lo que hace el jugador. */
  focus(on: boolean): void;
  /** El tema que debe sonar, o `null`. En silencio o en pausa se recuerda y vuelve al quitarlos. */
  music(title: string | null): void;
  /** Se acaba el tiempo: la música va más deprisa. Se puede llamar en cada fotograma. */
  hurry(on: boolean): void;
  /**
   * La música acompaña lo que pasa: 1, su volumen; más, sube; 0, se corta en seco. Vuelve a 1 al cambiar de tema.
   * Se puede llamar en cada fotograma.
   */
  swell(level: number): void;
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

const NOTHING_HELD: HeldSound = { setRate: () => {}, stop: () => {} };

export function createGameAudio({ backend, storage, rng, warn }: GameAudioDeps): GameAudio {
  let muted = storage.get(MUTE_KEY) === '1';
  let unlocked = false;
  let paused = false;
  let track: string | null = null;
  let hurried = false;
  let swollen = 1;
  const unknown = new Set<string>();
  const prepared = new Set<string>();
  const held = new Set<HeldSound>();
  const releaseAll = () => {
    for (const sound of [...held]) sound.stop();
  };

  /** Deja la música como toca según el silencio, la pausa y el gesto. */
  function syncMusic(): void {
    if (muted || paused || !unlocked) backend.pauseMusic();
    else backend.playMusic(track);
  }

  return {
    play(name, delayMs = 0, role = roleOf(name)) {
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
        backend.play({ source: resolved.source, rate, delayMs, role });
      } catch (error) {
        warn?.(`El sonido "${name}" no se ha podido reproducir: ${String(error)}`);
      }
    },
    hold(name) {
      const source = resolveSound(name)?.source;
      if (!source) warn?.(`No hay ningún efecto de sonido llamado "${name}"`);
      if (!source || muted || paused || !unlocked) return NOTHING_HELD;
      try {
        const playing = backend.hold(source);
        const sound: HeldSound = {
          setRate: (rate) => {
            if (held.has(sound)) playing.setRate(rate);
          },
          stop: () => {
            if (held.delete(sound)) playing.stop();
          },
        };
        held.add(sound);
        return sound;
      } catch (error) {
        warn?.(`El sonido "${name}" no se ha podido reproducir: ${String(error)}`);
        return NOTHING_HELD;
      }
    },
    load(names) {
      for (const name of names) {
        const source = resolveSound(name)?.source;
        if (source?.kind === 'recorded') backend.load(name, source.sound);
      }
    },
    cut() {
      releaseAll();
      backend.stopAll();
    },
    prepareSpeech(key, sound) {
      if (!sound) return;
      prepared.add(key);
      backend.prepareSpeech(key, sound);
    },
    say(key, onStart) {
      if (muted || !unlocked || !prepared.has(key)) return onStart?.();
      backend.say(key, onStart);
    },
    hush() {
      backend.hush();
    },
    focus(on) {
      backend.focus(on);
    },
    music(title) {
      if (title === track) return;
      track = title;
      if (title !== null) this.swell(1);
      syncMusic();
    },
    hurry(on) {
      if (on === hurried) return;
      hurried = on;
      backend.hurryMusic(on);
    },
    swell(level) {
      if (level === swollen) return;
      swollen = level;
      backend.swellMusic(level);
    },
    setPaused(value) {
      if (value === paused) return;
      paused = value;
      if (paused) releaseAll();
      syncMusic();
    },
    get muted() {
      return muted;
    },
    toggleMuted() {
      muted = !muted;
      if (muted) {
        storage.set(MUTE_KEY, '1');
        releaseAll();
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
    /** Los que se mantienen ahora mismo, con su velocidad. */
    held: [] as { source: SoundSource; rate: number }[],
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
    hold: (source: SoundSource) => {
      const sound = { source, rate: 1 };
      backend.held.push(sound);
      return {
        setRate: (rate: number) => void (sound.rate = rate),
        stop: () => void backend.held.splice(backend.held.indexOf(sound), 1),
      };
    },
    load: (name: string) => void backend.loaded.push(name),
    stopAll: () => void backend.stops++,
    prepareSpeech: (key: string) => void backend.prepared.push(key),
    say: (key: string, onStart?: () => void) => {
      backend.said.push(key);
      onStart?.();
    },
    hush: () => void backend.hushes++,
    playMusic: (title: string | null) => void (backend.playing = title),
    pauseMusic: () => void (backend.playing = null),
    /** Las veces que ha cambiado de ritmo, y cómo quedó cada una. */
    hurries: [] as boolean[],
    hurryMusic: (on: boolean) => void backend.hurries.push(on),
    /** Los volúmenes que se le han pedido a la música. */
    swells: [] as number[],
    swellMusic: (level: number) => void backend.swells.push(level),
    focused: false,
    focus: (on: boolean) => void (backend.focused = on),
  };
  return backend;
}
