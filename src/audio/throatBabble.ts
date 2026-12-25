/**
 * Balbuceo con la garganta simulada: convierte el plan de sílabas de siempre (`planBabble`) en los
 * movimientos de una boca. Cada sílaba junta los labios, los abre y pone una vocal al azar: «ba-bo-bi».
 */
import type { Rng } from '../core/rng';
import type { LayeredSound } from './layers';
import type { Mood, Syllable, VoiceProposal } from './voices';

/** Cómo es la garganta de alguien. */
export interface Mouth {
  /** De 0 (susurro) a 1 (voz apretada). */
  readonly tension: number;
  /** De 0 a 1: cuánto habla por la nariz. */
  readonly nariz?: number;
  /** De 0 a 1: cuánto abre la boca. Con poco, farfulla. */
  readonly abertura?: number;
  /** Aleteos de labios por segundo: resopla al hablar. */
  readonly pedorreta?: number;
}

type Points = [number, number][];

/** Dónde va la lengua y cuánto se aparta en cada vocal: a, e, i, o, u. */
const VOWELS = [
  [14, 2.8],
  [21, 2.6],
  [27, 2.1],
  [17.5, 2.05],
  [22.8, 2.05],
] as const;

const LIPS_OPEN = 1.5;
/** Casi juntos: cerrarlos del todo da un chasquido en cada sílaba. */
const LIPS_TOGETHER = 0.12;
/** Lo que se tensa la voz según el estado. */
const MOOD_TENSION: Readonly<Record<Mood, number>> = {
  tranquilo: 0,
  alterado: 0.08,
  enfadado: 0.2,
};

export function throatBabble(
  voice: VoiceProposal,
  plan: readonly Syllable[],
  mood: Mood,
  rng: Rng,
): LayeredSound {
  const mouth = voice.garganta;
  if (!mouth) throw new Error(`La voz ${voice.id} no usa la garganta`);
  const pitch: Points = [];
  const lips: Points = [];
  const position: Points = [];
  const opening: Points = [];
  const envelope: Points = [[0, 0]];
  const open = LIPS_TOGETHER + (LIPS_OPEN - LIPS_TOGETHER) * (mouth.abertura ?? 1);
  let durationS = 0;
  let loudest = 0;

  for (const { startS, durS, freqHz, endHz, volume } of plan) {
    const endS = startS + durS;
    const vowel = VOWELS[Math.floor(rng.next() * VOWELS.length)]!;
    pitch.push([startS, freqHz], [endS, endHz]);
    lips.push([startS, LIPS_TOGETHER], [startS + durS * 0.3, open], [endS, open * 0.6]);
    position.push([startS, vowel[0]], [endS, vowel[0]]);
    opening.push([startS, vowel[1]], [endS, vowel[1]]);
    envelope.push([startS, 0], [startS + durS * 0.2, volume], [startS + durS * 0.7, volume]);
    envelope.push([endS, 0]);
    durationS = Math.max(durationS, endS);
    loudest = Math.max(loudest, volume);
  }

  return {
    seed: `${voice.id}/${rng.next()}`,
    volume: loudest,
    layers: [
      {
        kind: 'throat',
        durationS,
        gain: 0.8,
        pitch,
        tension: [[0, Math.min(1, mouth.tension + MOOD_TENSION[mood])]],
        lips,
        tongue: { position, opening },
        envelope,
        ...(mouth.nariz ? { nose: [[0, mouth.nariz]] as const } : {}),
        ...(mouth.pedorreta ? { lipFlap: [[0, mouth.pedorreta]] as const } : {}),
      },
    ],
    ...(voice.efecto === 'eco'
      ? { echo: { delayS: 0.18, feedback: 0.35 * (voice.eco ?? 1) } }
      : {}),
  };
}
