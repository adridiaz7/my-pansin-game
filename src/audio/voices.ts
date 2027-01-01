/**
 * Voces de balbuceo sintético (Web Audio, sin grabaciones). Este archivo es puro: los datos y el
 * plan de sílabas. Tocarlo por el navegador está en `reproduccion.ts`.
 *
 * Cada tipo de cliente (y Pansin, los jefes y los enanos) tiene 2 o 3 propuestas. Una propuesta
 * suena en tres estados: tranquilo, alterado (más rápido) y enfadado (más grave y entrecortado).
 */
import type { BossId } from '../core/bosses';
import type { DrawnClientId } from '../core/clients';
import { type Rng } from '../core/rng';
import { ALCALDE_THROAT, BOSS_VOICES } from './bossVoices';
import { NEW_VOICES } from './newVoices';
import type { Mouth } from './throatBabble';

/** Quién habla: un tipo de cliente de `core/clients`, Pansin o un jefe. */
export type VoiceId =
  DrawnClientId | keyof typeof NEW_VOICES | 'pansin' | 'eloise' | 'gas' | BossId;
export type Mood = 'tranquilo' | 'alterado' | 'enfadado';
export type Wave = 'sine' | 'triangle' | 'square' | 'sawtooth';
export type VoiceEffect = 'ninguno' | 'metalico' | 'eco';

export interface VoiceProposal {
  /** Identificador único, por ejemplo `abuela-1`. */
  readonly id: string;
  readonly nombre: string;
  readonly descripcion: string;
  /** Frase de ejemplo que se escribe en la mesa de sonidos (solo texto, no se dice). */
  readonly frase: string;
  /** Tono base en Hz (estado tranquilo). */
  readonly tono: number;
  /** Sílabas por segundo en estado tranquilo. */
  readonly velocidad: number;
  readonly onda: Wave;
  /** 0 a 1: cuánto cambia el tono de una sílaba a la siguiente. */
  readonly variacion: number;
  /** Voces a la vez, desacompasadas (1 a 3). */
  readonly coros: number;
  /** Frecuencia central, en Hz, del filtro que da el timbre. */
  readonly filtro: number;
  readonly efecto: VoiceEffect;
  /**
   * Solo con `efecto: 'eco'`. 0 a 1: cuánta cola de eco lleva la voz (la voz seca no cambia).
   * Si no se pone, vale 1, el eco de siempre.
   */
  readonly eco?: number;
  /** Si está, habla como un narrador: cada tantas sílabas la frase cae y hay una pausa. */
  readonly silabasPorFrase?: number;
  /** Si está, habla con la garganta simulada: no se usan `onda` ni `filtro`. */
  readonly garganta?: Mouth;
}

/** Cómo cambia cada estado la voz: multiplicadores sobre la propuesta. */
export interface MoodShape {
  readonly tonoMul: number;
  readonly velocidadMul: number;
  /** Fracción de cada sílaba que suena (lo que queda es silencio: 1 es legato, 0.4 es entrecortado). */
  readonly corte: number;
  readonly volumen: number;
}

export const MOOD_SHAPES: Readonly<Record<Mood, MoodShape>> = {
  tranquilo: { tonoMul: 1, velocidadMul: 1, corte: 0.8, volumen: 0.5 },
  alterado: { tonoMul: 1.08, velocidadMul: 1.6, corte: 0.7, volumen: 0.6 },
  enfadado: { tonoMul: 0.82, velocidadMul: 1.1, corte: 0.4, volumen: 0.7 },
};

export const MOODS: readonly Mood[] = ['tranquilo', 'alterado', 'enfadado'];

/** Una sílaba planificada: cuándo empieza, cuánto dura y a qué tono. */
export interface Syllable {
  readonly startS: number;
  readonly durS: number;
  readonly freqHz: number;
  readonly endHz: number;
  readonly volume: number;
  /** Índice de la voz del coro (0 si hay una sola). */
  readonly coro: number;
}

const p = (
  id: string,
  nombre: string,
  descripcion: string,
  frase: string,
  tono: number,
  velocidad: number,
  onda: Wave,
  variacion: number,
  coros: number,
  filtro: number,
  efecto: VoiceEffect,
  eco?: number,
): VoiceProposal => ({
  id,
  nombre,
  descripcion,
  frase,
  tono,
  velocidad,
  onda,
  variacion,
  coros,
  filtro,
  efecto,
  // Solo se añade si se pide: así las voces sin `eco` quedan exactamente como estaban.
  ...(eco === undefined ? {} : { eco }),
});

/** Las propuestas de cada voz. Los valores son de partida: los decide el autor escuchando. */
export const VOICES: Readonly<Record<VoiceId, readonly VoiceProposal[]>> = {
  ...NEW_VOICES,
  ...BOSS_VOICES,
  abuela: [
    p(
      'abuela-1',
      'Abuela aguda y lenta',
      'Aguda y pausada, de abuela cariñosa.',
      'Hijo, ¿me traes el pan de ayer?',
      420,
      2.2,
      'triangle',
      0.3,
      1,
      1400,
      'ninguno',
    ),
    p(
      'abuela-2',
      'Abuela cascarrabias',
      'Más seca, con eco de pasillo.',
      '¡Que te veo, que te veo!',
      330,
      2.6,
      'triangle',
      0.5,
      1,
      1200,
      'eco',
    ),
    p(
      'abuela-3',
      'Abuela de radio vieja',
      'Suena a radio de cocina, con filtro metálico.',
      'Ya no hacen pan como antes.',
      380,
      2.0,
      'sine',
      0.2,
      1,
      900,
      'metalico',
    ),
  ],
  monja: [
    p(
      'monja-1',
      'Monja grave de coro',
      'Varias voces a la vez, graves y lentas.',
      'Bendito sea el bollo.',
      190,
      1.8,
      'sawtooth',
      0.1,
      3,
      800,
      'ninguno',
    ),
    p(
      'monja-2',
      'Monja con retintín',
      'Aguda y con retintín metálico.',
      'Esto no es lo que pedí, hija.',
      260,
      3.0,
      'square',
      0.5,
      1,
      2000,
      'metalico',
    ),
  ],
  luchador: [
    p(
      'luchador-4',
      'Luchador de ring, a gritos',
      'Chillón y agudo, de presentador de lucha libre con micro roto.',
      '¡Y ahora, el bollo que vuela!',
      420,
      3.2,
      'sawtooth',
      0.5,
      2,
      1700,
      'ninguno',
    ),
    p(
      'luchador-5',
      'Luchador de cuerdas flojas',
      'Hueco y resoplando, con voz de máscara de cuero.',
      'Ah... ah... ¡la bolsa de pan!',
      110,
      1.3,
      'sine',
      0.15,
      1,
      350,
      'metalico',
    ),
    p(
      'luchador-6',
      'Luchador de lágrima fácil',
      'Nasal y dramático, con gorgoteo de llanto.',
      'Snif... ¿y el mío dónde está?',
      260,
      2.6,
      'triangle',
      0.8,
      3,
      2500,
      'eco',
      0.5,
    ),
  ],
  bailarina: [
    p(
      'bailarina-1',
      'Cajita de música',
      'Aguda y melodiosa, de cajita de música.',
      '¡Un croissant, un croissant, un croissant!',
      880,
      4.0,
      'sine',
      0.25,
      1,
      3000,
      'ninguno',
    ),
    p(
      'bailarina-2',
      'Bailarina chillona',
      'Rápida, con mucha variación de tono.',
      '¡Ay, que me pongo en punta!',
      700,
      5.2,
      'triangle',
      0.7,
      1,
      2200,
      'ninguno',
    ),
  ],
  gallina: [
    p(
      'gallina-1',
      'Gallina cacareante',
      'Muy rápida y picada, como un cacareo.',
      '¡Co-co-co, quiero huevos!',
      600,
      6.0,
      'square',
      0.8,
      1,
      1800,
      'ninguno',
    ),
    p(
      'gallina-2',
      'Gallina culta',
      'Más pausada, con un deje de maestra.',
      'Cuac, es decir, cocoricó.',
      520,
      4.5,
      'triangle',
      0.4,
      1,
      1500,
      'ninguno',
    ),
  ],
  hamster: [
    p(
      'hamster-1',
      'Hámster rápido',
      'Chillón y muy veloz.',
      '¡Mis mejillas, mis mejillas!',
      1100,
      7.0,
      'sine',
      0.3,
      1,
      3500,
      'ninguno',
    ),
    p(
      'hamster-2',
      'Hámster con carrillos',
      'Más grueso, con vibrato.',
      'Guardo para el invierno, ¿vale?',
      900,
      6.0,
      'triangle',
      0.5,
      1,
      2500,
      'ninguno',
    ),
  ],
  rana: [
    p(
      'rana-1',
      'Rana gorjeante',
      'Gorjeo con poco eco de charca.',
      'Croa, croa, ¿y mi pedido?',
      240,
      3.5,
      'sine',
      0.6,
      1,
      1000,
      'eco',
      0.4,
    ),
    p(
      'rana-2',
      'Rana de pantano',
      'Grave y cuadrada, de pantano.',
      'Glub, glub, glub.',
      150,
      2.4,
      'square',
      0.3,
      1,
      600,
      'ninguno',
    ),
  ],
  vater: [
    p(
      'vater-1',
      'Váter hueco con eco',
      'Lento y hueco, como si hablara desde dentro.',
      'Glu, glu, te veo, Pansin.',
      160,
      1.6,
      'triangle',
      0.2,
      1,
      500,
      'eco',
      0.35,
    ),
    p(
      'vater-2',
      'Váter metálico',
      'Metálico, con ring de cañería.',
      'Hip, hip, qué atasco tienes.',
      300,
      2.0,
      'square',
      0.2,
      1,
      900,
      'metalico',
    ),
  ],
  enanos: [
    p(
      'enanos-1',
      'Tres enanos a la vez',
      'Tres voces desacompasadas, graves.',
      'Pan, pan, pan. ¡Pan!',
      300,
      3.2,
      'sawtooth',
      0.5,
      3,
      1400,
      'ninguno',
    ),
    p(
      'enanos-2',
      'Enanos chillones',
      'Tres voces agudas y metálicas.',
      '¡Que vienen los cabezones!',
      480,
      4.0,
      'square',
      0.6,
      3,
      2000,
      'metalico',
    ),
    p(
      'enanos-3',
      'Enanos en eco de cueva',
      'Dos voces con eco largo.',
      'Ahí va, ahí va, ahí va.',
      260,
      2.6,
      'triangle',
      0.4,
      2,
      1000,
      'eco',
    ),
  ],
  /** La amada. Elegida por el autor el 2027-01-01 en `bocetos/eloise-voz.html`; antes tomaba prestada la de la ópera. */
  eloise: [
    {
      ...p(
        'eloise-1',
        'Ogra ronca',
        'Grave, apretada y rasposa: parece que gruñe hasta cuando te quiere.',
        '¿Un gatillazo?',
        136,
        3,
        'sawtooth',
        0.5,
        1,
        1000,
        'ninguno',
      ),
      garganta: { tension: 0.95, nariz: 0.25, abertura: 0.85 },
    },
  ],
  /** El guía del modo infinito. Habla con los labios sueltos: es un gas. */
  gas: [
    {
      ...p(
        'gas-1',
        'Genio de cuesco',
        'Habla a pedorretas, con el eco del sitio de donde viene.',
        '¡Quieto todo el mundo! ¿Eso lleva chorizo?',
        150,
        3,
        'sawtooth',
        0.75,
        1,
        900,
        'eco',
        0.55,
      ),
      garganta: { tension: 0.42, nariz: 0.35, abertura: 0.9, pedorreta: 19 },
    },
    {
      ...p(
        'gas-2',
        'Gas silencioso',
        'Más grave y casi sin voz: de los que no avisan.',
        'De ahí vengo yo.',
        105,
        2.4,
        'triangle',
        0.4,
        1,
        700,
        'eco',
        0.8,
      ),
      garganta: { tension: 0.2, nariz: 0.4, abertura: 0.8, pedorreta: 13 },
    },
  ],
  pansin: [
    p(
      'pansin-1',
      'Pansin apurado',
      'Aguda y apurada, de panadero con prisa.',
      '¡Un momento, que me explota el horno!',
      220,
      3.5,
      'sawtooth',
      0.5,
      1,
      1300,
      'ninguno',
    ),
    p(
      'pansin-2',
      'Pansin con retortijón',
      'Grave y entrecortada, de quien tiene un retortijón.',
      'Ay, ay, ay... ¿dónde está el baño?',
      140,
      2.2,
      'triangle',
      0.4,
      1,
      700,
      'ninguno',
    ),
    p(
      'pansin-3',
      'Pansin de panadero',
      'Voz de panadero sereno, sin prisa.',
      'Tranquila, que sale recién hecho.',
      190,
      2.8,
      'sine',
      0.3,
      1,
      1000,
      'ninguno',
    ),
  ],
  alcalde: [
    p(
      'alcalde-1',
      'Alcalde pomposo',
      'Grave y de discurso, lento y soporífero, con poco eco de salón.',
      'Ciudadanos: ¡más chocolate!',
      170,
      1.4,
      'sawtooth',
      0.1,
      2,
      900,
      'eco',
      0.35,
    ),
    p(
      'alcalde-2',
      'Alcalde de megafonía',
      'Metálico, como por megafonía de plaza.',
      'Vecinos, mantengan la calma.',
      130,
      2.5,
      'square',
      0.3,
      1,
      1100,
      'metalico',
    ),
    ALCALDE_THROAT,
  ],
};

/** Todas las propuestas, en una sola lista (para la mesa y los tests). */
export function allVoiceProposals(): readonly { voiceId: VoiceId; proposal: VoiceProposal }[] {
  return (Object.keys(VOICES) as VoiceId[]).flatMap((voiceId) =>
    VOICES[voiceId].map((proposal) => ({ voiceId, proposal })),
  );
}

/**
 * Plan de sílabas de una voz en un estado, durante `durationS` segundos. Es una función pura con
 * el RNG con semilla: la misma semilla da siempre el mismo balbuceo.
 */
export function planBabble(
  voice: VoiceProposal,
  mood: Mood,
  rng: Rng,
  durationS: number,
): Syllable[] {
  const shape = MOOD_SHAPES[mood];
  const rate = voice.velocidad * shape.velocidadMul;
  const step = 1 / rate;
  const syllables: Syllable[] = [];
  const phrase = voice.silabasPorFrase;
  let t = 0;
  for (let n = 0; t < durationS; n++) {
    const place = phrase ? (n % phrase) / (phrase - 1) : 0;
    const fall = phrase ? 1.3 - 0.45 * place : 1;
    const base = voice.tono * shape.tonoMul * fall * (1 + (rng.next() * 2 - 1) * voice.variacion);
    const glide = 1 + (rng.next() * 2 - 1) * 0.25;
    const dur = step * shape.corte * (0.9 + rng.next() * 0.2);
    const volume = shape.volumen * (0.85 + rng.next() * 0.15);
    for (let coro = 0; coro < voice.coros; coro++) {
      // Cada voz del coro llega un poco desfasada y con un tono algo distinto.
      const offset = voice.coros > 1 ? rng.next() * 0.03 : 0;
      const detune = 1 + (coro - (voice.coros - 1) / 2) * 0.04;
      const startS = t + offset;
      if (startS >= durationS) continue;
      syllables.push({
        startS,
        durS: Math.min(dur, durationS - startS),
        freqHz: base * detune,
        endHz: base * detune * glide,
        volume: volume / voice.coros,
        coro,
      });
    }
    t += step * (1 + (rng.next() * 2 - 1) * 0.1);
    if (place === 1) t += step * 1.2;
  }
  return syllables;
}
