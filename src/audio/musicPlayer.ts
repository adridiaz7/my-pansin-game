/**
 * La música en el navegador. Usa un `<audio>`, que va leyendo el archivo: descodificar entero un tema
 * de cuatro minutos ocuparía unos 80 MB de memoria, demasiado para un móvil.
 */
import { AUDIO, DEFAULT_SETTINGS } from '../config';
import { DUEL_MUSIC, MUSIC_GAIN, MUSIC_TAIL_S } from './music';

/** Cada cuánto se mueve el volumen mientras sube o baja. */
const FADE_STEP_MS = 40;
/** Con cuánta antelación se prepara la vuelta siguiente, en segundos. */
const NEXT_LAP_S = 5;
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
  /** Se acaba el tiempo: el tema se acelera poco a poco, y al quitarlo vuelve a su ritmo. */
  hurry(on: boolean): void;
  /** Multiplica el volumen. Con 0 se corta en seco. */
  swell(level: number): void;
}

export function createMusicPlayer(): MusicPlayer {
  let element: HTMLAudioElement | undefined;
  /** La vuelta anterior, que acaba de apagarse por debajo de la nueva. */
  let fading: HTMLAudioElement | undefined;
  let lapTimer: number | undefined;
  let current: string | null = null;
  let ducked = false;
  let playing = false;
  let swollen = 1;
  let timer: number | undefined;
  let rate = 1;
  let rateTimer: number | undefined;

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
    Math.min(
      1,
      FULL *
        swollen *
        (MUSIC_GAIN[current ?? ''] ?? 1) *
        Math.min(ducked ? AUDIO.musicDuck : 1, playing ? AUDIO.mix.musicWhilePlaying : 1),
    );
  const adjust = () => {
    if (element && current !== null && !element.paused) fadeTo(level());
  };

  function setRate(value: number): void {
    rate = value;
    if (element) element.playbackRate = rate;
  }

  function rateTo(target: number): void {
    clearInterval(rateTimer);
    const { rate: top, ms } = AUDIO.musicHurry;
    const step = ((top - 1) * FADE_STEP_MS) / ms;
    rateTimer = window.setInterval(() => {
      const left = target - rate;
      setRate(Math.abs(left) <= step ? target : rate + Math.sign(left) * step);
      if (rate === target) clearInterval(rateTimer);
    }, FADE_STEP_MS);
  }

  function stop(): void {
    clearInterval(timer);
    clearTimeout(lapTimer);
    for (const each of [element, fading]) {
      each?.pause();
      each?.removeAttribute('src');
    }
    element = fading = undefined;
  }

  /** Un tema que acaba en silencio no se repite solo: la vuelta siguiente entra al empezar esa cola. */
  function open(url: string, tailS: number | undefined): HTMLAudioElement {
    const lap = new Audio(url);
    // Más deprisa, pero en su tono.
    lap.preservesPitch = true;
    lap.playbackRate = rate;
    lap.loop = tailS === undefined;
    if (tailS === undefined) return lap;
    let next: HTMLAudioElement | undefined;
    lap.addEventListener('timeupdate', () => {
      const leftS = lap.duration - tailS - lap.currentTime;
      if (lap !== element || lap.paused || !(leftS < NEXT_LAP_S)) return;
      next ??= open(url, tailS);
      // El aviso llega unas cuatro veces por segundo: el momento justo lo da el temporizador.
      clearTimeout(lapTimer);
      lapTimer = window.setTimeout(
        () => {
          if (lap !== element || lap.paused || !next) return;
          next.volume = lap.volume;
          fading = lap;
          element = next;
          element.playbackRate = rate;
          next.play().catch(() => {});
          // Si estaba subiendo o bajando, sigue en la nueva.
          fadeTo(level());
        },
        Math.max(0, (leftS * 1000) / rate),
      );
    });
    return lap;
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
        element = open(url, MUSIC_TAIL_S[title]);
        // El del duelo entra de golpe, con el láser.
        element.volume = title === DUEL_MUSIC ? level() : 0;
      }
      // El navegador puede negarse si aún no ha habido un gesto: se vuelve a pedir con el siguiente.
      element.play().catch(() => {});
      fadeTo(level());
    },
    pause() {
      clearInterval(timer);
      // Si se estaba apagando, se acaba de apagar.
      if (current === null) stop();
      else {
        clearTimeout(lapTimer);
        element?.pause();
        fading?.pause();
      }
    },
    duck(on) {
      ducked = on;
      adjust();
    },
    focus(on) {
      playing = on;
      adjust();
    },
    swell(value) {
      swollen = value;
      if (value > 0 || !element) return adjust();
      clearInterval(timer);
      element.volume = 0;
    },
    hurry(on) {
      rateTo(on ? AUDIO.musicHurry.rate : 1);
    },
  };
}
