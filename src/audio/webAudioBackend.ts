/** El audio de verdad: los efectos ZzFX por Web Audio (`reproduccion.ts`). */
import { AUDIO, DEFAULT_SETTINGS } from '../config';
import type { AudioBackend } from './gameAudio';
import { createMusicPlayer } from './musicPlayer';
import { createRecordedPlayer } from './recordedPlayer';
import { createSpeechPlayer } from './speechPlayer';
import { activarAudio, ajustarVolumen, pararTodo, reproducirVariante } from './reproduccion';

export function createWebAudioBackend(): AudioBackend {
  ajustarVolumen(AUDIO.masterVolume * DEFAULT_SETTINGS.sfxVolume);
  const music = createMusicPlayer();
  const speech = createSpeechPlayer();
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
    play({ source, rate, delayMs }) {
      const delayS = delayMs / 1000;
      if (source.kind === 'zzfx') reproducirVariante(source.variant, rate, delayS);
      else if (!recorded.play(source.name, rate, delayS) && source.fallback) {
        reproducirVariante(source.fallback, rate, delayS);
      }
    },
    stopAll() {
      pararTodo();
      hush();
    },
    load: recorded.load,
    prepareSpeech: speech.prepare,
    say(key) {
      speech.say(key);
      music.duck(true);
    },
    hush,
    playMusic: music.play,
    pauseMusic: music.pause,
  };
}
