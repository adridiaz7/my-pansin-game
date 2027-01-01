/** El audio de verdad: los efectos ZzFX por Web Audio (`reproduccion.ts`). */
import { AUDIO, DEFAULT_SETTINGS } from '../config';
import type { AudioBackend } from './gameAudio';
import { createMusicPlayer } from './musicPlayer';
import { createRecordedPlayer } from './recordedPlayer';
import { createSpeechPlayer } from './speechPlayer';
import {
  activarAudio,
  ajustarVolumen,
  mantenerVariante,
  pararTodo,
  reproducirVariante,
} from './reproduccion';

export function createWebAudioBackend(): AudioBackend {
  ajustarVolumen(AUDIO.masterVolume * DEFAULT_SETTINGS.sfxVolume);
  const music = createMusicPlayer();
  // Al acabar de hablar, la música vuelve a su sitio.
  const speech = createSpeechPlayer(() => music.duck(false));
  const recorded = createRecordedPlayer();
  const hush = () => {
    speech.hush();
    music.duck(false);
  };
  return {
    resume() {
      // Si el navegador aún no lo permite, se volverá a intentar con el gesto siguiente.
      activarAudio().catch(() => {});
    },
    play({ source, rate, delayMs, role }) {
      const delayS = delayMs / 1000;
      if (source.kind === 'zzfx') reproducirVariante(source.variant, rate, delayS, role);
      else if (!recorded.play(source.name, rate, delayS, role) && source.fallback) {
        reproducirVariante(source.fallback, rate, delayS, role);
      }
    },
    hold(source) {
      if (source.kind === 'zzfx') return mantenerVariante(source.variant);
      const held = recorded.hold(source.name);
      if (held) return held;
      if (source.fallback) return mantenerVariante(source.fallback);
      return { setRate: () => {}, stop: () => {} };
    },
    stopAll() {
      pararTodo();
      hush();
    },
    load: recorded.load,
    prepareSpeech: speech.prepare,
    say(key, onStart) {
      speech.say(key, onStart);
      music.duck(true);
    },
    hush,
    playMusic: music.play,
    pauseMusic: music.pause,
    hurryMusic: music.hurry,
    swellMusic: music.swell,
    focus(on) {
      speech.focus(on);
      music.focus(on);
    },
  };
}
