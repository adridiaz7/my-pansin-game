/**
 * Cómo habla cada personaje cuando dice una frase de verdad: parte de su propuesta elegida en
 * `voices.ts` y añade la velocidad en sílabas, el tono de la garganta y, a quien no la tenía, una
 * boca de partida. Son valores de partida: los retoca el autor con la mesa de voces.
 */
import { VOICE_CHOICES } from './voiceChoices';
import type { Language } from './syllables';
import type { Mouth } from './throatBabble';
import { VOICES, type VoiceId, type VoiceProposal } from './voices';

export interface SpeechStyle {
  /** La propuesta de la que sale: timbre, eco, coro y lo que cambia el tono. */
  readonly voice: VoiceProposal;
  /** Sílabas por segundo, tranquilo. */
  readonly rate: number;
  /** Tono de la garganta, en Hz. Las voces muy agudas bajan: ahí arriba no se distinguen vocales. */
  readonly tono: number;
  readonly mouth: Mouth;
  /** Con qué reglas lee; si falta, en español. */
  readonly language?: Language;
}

/** Retoques del autor: multiplican lo del personaje. */
export interface VoiceSettings {
  readonly velocidad: number;
  readonly tono: number;
}

/** Sin elección del autor (el luchador y los clientes nuevos) se parte de la primera propuesta. */
const style = (id: VoiceId, rate: number, tono: number, mouth?: Mouth): SpeechStyle => {
  const voice = VOICES[id].find((p) => p.id === VOICE_CHOICES[id]) ?? VOICES[id][0]!;
  return { voice, rate, tono, mouth: mouth ?? voice.garganta! };
};

export const SPEECH_STYLES: Readonly<Record<VoiceId, SpeechStyle>> = {
  alcalde: { ...style('alcalde', 7, 105), language: 'va' },
  abuela: style('abuela', 7.2, 290, { tension: 0.5, nariz: 0.25, abertura: 0.85 }),
  dormilon: style('dormilon', 7.2, 100),
  bohemio: style('bohemio', 8, 215),
  escritor: style('escritor', 6.8, 120),
  gigante: style('gigante', 6.6, 80),
  pirata: style('pirata', 6.8, 125),
  informatico: style('informatico', 8.5, 245),
  pansin: style('pansin', 8, 200, { tension: 0.75 }),
  eloise: style('eloise', 6.6, 136),
  gas: style('gas', 6.6, 135),
  funcionaria: style('funcionaria', 6.8, 240, { tension: 0.45, nariz: 0.5, abertura: 0.7 }),
  abueloRadio: style('abueloRadio', 6.8, 125, { tension: 0.85, nariz: 0.2 }),
  opera: style('opera', 6.5, 330, { tension: 0.55 }),
  caballero: style('caballero', 6.5, 125, { tension: 0.7, abertura: 0.8 }),
  momia: style('momia', 6.6, 95, { tension: 0.25, nariz: 0.5, abertura: 0.3 }),
  mago: style('mago', 7.8, 300, { tension: 0.65, nariz: 0.3 }),
  buzo: style('buzo', 6.8, 240, { tension: 0.5, abertura: 0.55 }),
  medioSenor: style('medioSenor', 6.6, 145, { tension: 0.55, nariz: 0.3 }),
  alien: style('alien', 7.4, 380, { tension: 0.6, nariz: 0.6 }),
  dibujo: style('dibujo', 7.2, 370, { tension: 0.5, abertura: 0.8 }),
  centauro: style('centauro', 6.4, 120, { tension: 0.4, nariz: 0.3, pedorreta: 22 }),
  monja: style('monja', 6.6, 185, { tension: 0.6 }),
  luchador: style('luchador', 8, 270, { tension: 0.9 }),
  bailarina: style('bailarina', 8, 400, { tension: 0.45 }),
  gallina: style('gallina', 8.5, 360, { tension: 0.8, nariz: 0.5 }),
  hamster: style('hamster', 8.6, 430, { tension: 0.6, abertura: 0.6 }),
  rana: style('rana', 7, 190, { tension: 0.5, abertura: 0.6, nariz: 0.4 }),
  vater: style('vater', 6.4, 135, { tension: 0.45, abertura: 0.7 }),
  enanos: style('enanos', 8, 310, { tension: 0.7 }),
};

/**
 * Lo que eligió el autor en la mesa de voces (2026-12-25). La velocidad, a 1 en todas desde el 2026-12-27: quiere
 * que hablen con la misma cadencia. Los clientes, con sus valores de partida.
 */
export const VOICE_SETTINGS: Readonly<Partial<Record<VoiceId, VoiceSettings>>> = {
  alcalde: { velocidad: 1, tono: 1 },
  dormilon: { velocidad: 1, tono: 0.8 },
  bohemio: { velocidad: 1, tono: 1.05 },
  escritor: { velocidad: 1, tono: 0.9 },
  gigante: { velocidad: 1, tono: 0.85 },
  pirata: { velocidad: 1, tono: 0.8 },
  pansin: { velocidad: 1, tono: 1.6 },
};
