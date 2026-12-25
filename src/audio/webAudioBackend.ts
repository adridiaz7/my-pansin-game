/** El audio de verdad: los efectos ZzFX por Web Audio (`reproduccion.ts`). */
import { AUDIO, DEFAULT_SETTINGS } from '../config';
import type { AudioBackend } from './gameAudio';
import { createMusicPlayer } from './musicPlayer';
import { createSpeechPlayer } from './speechPlayer';
import { activarAudio, ajustarVolumen, pararTodo, reproducirVariante } from './reproduccion';

export function createWebAudioBackend(): AudioBackend {
  ajustarVolumen(AUDIO.masterVolume * DEFAULT_SETTINGS.sfxVolume);
  const music = createMusicPlayer();
  const speech = createSpeechPlayer();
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
      if (source.kind === 'file') {
        console.warn(`Los sonidos grabados aún no se reproducen: ${source.url}`);
        return;
      }
      reproducirVariante(source.variant, rate, delayMs / 1000);
    },
    stopAll() {
      pararTodo();
      hush();
    },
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
