/**
 * Lo que dice un personaje, convertido en sonido: la garganta simulada lee la frase sílaba a sílaba,
 * con la voz que eligió el autor. Puro: da los datos del sonido y no lo calcula.
 */
import { SPEECH_STYLES, VOICE_SETTINGS } from './speechStyles';
import { speakText, type SpokenText } from './textVoice';
import type { Mood, VoiceId } from './voices';

export const speechSound = (speaker: VoiceId, text: string, mood: Mood): SpokenText =>
  speakText(SPEECH_STYLES[speaker], 'A', text, mood, VOICE_SETTINGS[speaker]);
