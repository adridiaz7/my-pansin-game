/**
 * La música en el navegador. Usa un `<audio>`, que va leyendo el archivo: descodificar entero un tema
 * de cuatro minutos ocuparía unos 80 MB de memoria, demasiado para un móvil.
 */
import { AUDIO, DEFAULT_SETTINGS } from '../config';
import { MUSIC_GAIN } from './music';

/** Cada cuánto se mueve el volumen mientras sube o baja. */
const FADE_STEP_MS = 40;
const FULL = AUDIO.masterVolume * DEFAULT_SETTINGS.musicVolume;

/** Solo las direcciones: cada tema se pide cuando va a sonar, no al cargar el juego. */
const FILES = import.meta.glob<string>('../../assets/audio/music/*.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** `undefined` si el archivo no está en `assets/audio/music/`. */
function musicUrl(title: string): string | undefined {
  return FILES[`../../assets/audio/music/${title}.mp3`];
}

export interface MusicPlayer {
  /** Pone un tema desde el principio, o lo reanuda si ya es ese. `null` lo apaga poco a poco. */
  play(title: string | null): void;
  pause(): void;
  /** Baja la música mientras alguien habla. */
  duck(on: boolean): void;
  /** Y también mientras se juega un microjuego. */
  focus(on: boolean): void;
}

export function createMusicPlayer(): MusicPlayer {
  let element: HTMLAudioElement | undefined;
  let current: string | null = null;
  let ducked = false;
  let playing = false;
  let timer: number | undefined;

  function fadeTo(target: number, done?: () => void): void {
    clearInterval(timer);
    const step = (FULL * FADE_STEP_MS) / AUDIO.musicFadeMs;
    timer = window.setInterval(() => {
      if (!element) return clearInterval(timer);
      const left = target - element.volume;
      element.volume = Math.abs(left) <= step ? target : element.volume + Math.sign(left) * step;
      if (element.volume !== target) return;
      clearInterval(timer);
      done?.();
    }, FADE_STEP_MS);
  }
  const level = () =>
    FULL *
    (MUSIC_GAIN[current ?? ''] ?? 1) *
    Math.min(ducked ? AUDIO.musicDuck : 1, playing ? AUDIO.mix.musicWhilePlaying : 1);
  const adjust = () => {
    if (element && current !== null && !element.paused) fadeTo(level());
  };

  function stop(): void {
    clearInterval(timer);
    element?.pause();
    element?.removeAttribute('src');
    element = undefined;
  }

  return {
    play(title) {
      if (title === null) {
        current = null;
        if (element) fadeTo(0, stop);
        return;
      }
      if (title !== current || !element) {
        stop();
        current = title;
        const url = musicUrl(title);
        if (!url) return console.warn(`Falta la música «${title}» en assets/audio/music`);
        element = new Audio(url);
        element.loop = true;
        element.volume = 0;
      }
      // El navegador puede negarse si aún no ha habido un gesto: se vuelve a pedir con el siguiente.
      element.play().catch(() => {});
      fadeTo(level());
    },
    pause() {
      clearInterval(timer);
      // Si se estaba apagando, se acaba de apagar.
      if (current === null) stop();
      else element?.pause();
    },
    duck(on) {
      ducked = on;
      adjust();
    },
    focus(on) {
      playing = on;
      adjust();
    },
  };
}
