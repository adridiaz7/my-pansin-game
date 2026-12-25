/**
 * Lo que dice un personaje, convertido en sonido: su voz elegida, un rato según lo larga que sea la
 * frase. Puro: da los datos del sonido y no lo calcula.
 */
import { SPEECH } from '../config';
import { createRng } from '../core/rng';
import type { LayeredSound } from './layers';
import { VOICE_CHOICES } from './seleccion';
import { throatBabble } from './throatBabble';
import { planBabble, VOICES, type Mood, type VoiceId } from './voices';

/** `undefined` si su voz elegida no usa la garganta: las demás aún no se han conectado al juego. */
export function speechSound(speaker: VoiceId, text: string, mood: Mood): LayeredSound | undefined {
  const voice = VOICES[speaker].find(({ id }) => id === VOICE_CHOICES[speaker]);
  if (!voice?.garganta) return undefined;
  // La semilla es la propia frase: siempre la dice igual, como si fuera una grabación.
  const rng = createRng(`${voice.id}/${text}`);
  const seconds = Math.min(SPEECH.maxMs, Math.max(SPEECH.minMs, text.length * SPEECH.perLetterMs));
  return throatBabble(voice, planBabble(voice, mood, rng, seconds / 1000), mood, rng);
}
