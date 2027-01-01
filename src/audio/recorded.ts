/**
 * Los sonidos que no salen de ZzFX: grabaciones y recetas por capas (`layers.ts`). Los de la intro, tal
 * como los eligió el autor.
 *
 * Una grabación se busca en `assets/audio/sfx/` por su número de Freesound, con el que empieza el nombre
 * del archivo al descargarlo. Mientras no esté, suena su sustituto sintético.
 */
import type { Curve, LayeredSound, Layer, Mode } from './layers';
import type { Mood, VoiceId } from './voices';
import { FIGHT } from './goofySfx';
import { speechSound } from './speech';
import { SPEECH_STYLES } from './speechStyles';
import { speakText } from './textVoice';
import { es } from '../i18n/es';

export interface Clip {
  readonly kind: 'clip';
  /** Su número en Freesound. */
  readonly id: string;
  /** A cuánto llega su punto más fuerte, de 0 a 1. */
  readonly volume: number;
  /** Desde dónde se busca el primer ruido: para saltarse lo que lleve delante. */
  readonly fromS?: number;
  /** Cuánto suena como mucho, contando desde que se oye algo; sin él, entera. */
  readonly lastsS?: number;
  /** Cuánto tarda en apagarse al final. */
  readonly fadeS?: number;
  /** El efecto del catálogo que suena mientras falte el archivo. */
  readonly fallback?: string;
}

export interface Layered {
  readonly kind: 'layered';
  readonly sound: LayeredSound;
}

export type RecordedSound = Clip | Layered;

const clip = (
  id: string,
  volume: number,
  rest: Partial<Pick<Clip, 'fromS' | 'lastsS' | 'fadeS' | 'fallback'>> = {},
): Clip => ({ kind: 'clip', id, volume, ...rest });
const layered = (seed: string, volume: number, layers: readonly Layer[]): Layered => ({
  kind: 'layered',
  sound: { seed, volume, layers },
});

/** Lo que se dice en las escenas que corren solas: suena como un ruido más. */
const says = (who: VoiceId, text: string, mood: Mood): Layered => ({
  kind: 'layered',
  sound: speechSound(who, text, mood).sound,
});
/** Ella, llamándole a voces: una soprano que alarga las sílabas. */
const AMADA = { ...SPEECH_STYLES.opera, rate: 2.4 };

const PAN: readonly Mode[] = [
  [520, 0.35, 1],
  [1130, 0.28, 0.7],
  [2240, 0.2, 0.5],
];
const CHAIN: readonly Mode[] = [
  [2350, 0.05, 1],
  [3720, 0.04, 0.8],
  [5480, 0.03, 0.5],
];
const BOARD: readonly Mode[] = [
  [240, 0.05, 1],
  [560, 0.03, 0.6],
  [1240, 0.015, 0.3],
];
const SOFT: readonly Mode[] = [
  [130, 0.03, 1],
  [260, 0.02, 0.5],
];
/** El porro al tirar de él. */
const EMBERS: Curve = Array.from({ length: 19 }, (_, i) => [
  0.04 + i * 0.043 + ((i * 7) % 5) * 0.006,
  0.4 + ((i * 13) % 7) / 10,
]);
/** Aire por un tubo: entra y sale de golpe, como una máquina. `bend`: por cuánto cambia de tono al acabar. */
const throughTube = (
  at: number,
  durationS: number,
  tones: readonly number[],
  gains: readonly number[],
  bend: number,
): Layer[] =>
  tones.map((tone, i) => ({
    kind: 'noise',
    at,
    durationS,
    gain: gains[i]!,
    cutoff: [
      [0, tone],
      [durationS, tone * bend],
    ],
    q: 7 + i * 1.5,
    envelope: [
      [0, 0],
      [0.05, 0.85],
      [durationS * 0.75, 1],
      [durationS - 0.05, 0.8],
      [durationS, 0],
    ],
  }));
const RATTLE: Curve = [0, 0.04, 0.07, 0.12, 0.16, 0.21, 0.3].map((at, i) => [at, 1 - i * 0.1]);

const FART = 'pedoSismico';
const FLUSH = 'banoPansin';

export const RECORDED = {
  'intro.noche': clip('467097', 0.18, { lastsS: 21, fadeS: 2.5 }),
  'intro.tripas': clip('695997', 0.6, { lastsS: 1.6, fadeS: 0.3, fallback: 'tripas' }),
  'intro.pedo': clip('555418', 0.65, { lastsS: 1.8, fadeS: 0.2, fallback: FART }),
  /** El mismo, cortito: para soltarlos en ráfaga. */
  'intro.pedito': clip('555418', 0.55, { lastsS: 0.32, fadeS: 0.12, fallback: FART }),
  'intro.asoman': clip('245645', 0.45, { fallback: 'pasos' }),
  'intro.luz': clip('257958', 0.5, { lastsS: 0.5, fadeS: 0.05, fallback: 'apagon' }),
  'intro.chichon': layered('chichon-sarten', 0.6, [
    { kind: 'knock', durationS: 1, gain: 1, hits: [[0, 1]], modes: PAN },
    {
      kind: 'tone',
      durationS: 0.15,
      gain: 0.7,
      frequency: [
        [0, 150],
        [0.15, 67],
      ],
      envelope: [
        [0, 1],
        [0.045, 0.35],
        [0.15, 0],
      ],
    },
  ]),
  /** Ella contra los tres cabezones, a oscuras. */
  'intro.pelea': { kind: 'layered', sound: FIGHT },
  'intro.pansiiin': {
    kind: 'layered',
    sound: speakText(AMADA, 'A', es.anoche.shout, 'alterado').sound,
  },
  'intro.yavoy': says('pansin', es.anoche.yes, 'alterado'),
  'intro.novoy': says('pansin', es.anoche.no, 'tranquilo'),
  'final.enanos.full': says('enanos', es.finale.full.verdict, 'alterado'),
  'final.enanos.partial': says('enanos', es.finale.partial.verdict, 'tranquilo'),
  'final.enanos.failed': says('enanos', es.finale.failed.verdict, 'enfadado'),
  'intro.suspiro': clip('799579', 0.5, { lastsS: 1.6, fadeS: 0.3, fallback: 'suspiro' }),
  'intro.huida': clip('316924', 0.5, { lastsS: 3.2, fadeS: 0.6, fallback: 'pasos' }),
  'intro.zapato': clip('411198', 0.55, { lastsS: 0.9, fadeS: 0.15, fallback: 'plop' }),
  'intro.tablon': clip('391961', 0.7, { lastsS: 1.3, fadeS: 0.4, fallback: 'portazo' }),
  'intro.cisterna': clip('274448', 0.5, { lastsS: 4, fadeS: 1.5, fallback: FLUSH }),
  'intro.shitty': clip('518699', 0.7, { lastsS: 1.8, fadeS: 0.2, fallback: FART }),
  'intro.balanceo': clip('590147', 0.4, { lastsS: 1.8, fadeS: 0.4 }),
  'intro.carteles': clip('593458', 0.45, { lastsS: 1.5, fadeS: 0.5, fallback: 'encajar' }),
  'intro.obras': layered('cadenas-tiron', 0.5, [
    { kind: 'knock', durationS: 0.6, gain: 0.7, hits: RATTLE, modes: CHAIN },
    { kind: 'knock', at: 0.2, durationS: 0.4, gain: 1, hits: [[0, 1]], modes: BOARD },
  ]),
  'intro.amanece': clip('649270', 0.5, { lastsS: 2.4, fadeS: 0.8 }),
  'intro.pasos': clip('119914', 0.55, { lastsS: 1.7, fadeS: 0.2, fallback: 'pasos' }),
  /** Uno suelto, el del jugador al andar por la tienda: tacón y punta sobre madera. */
  'intro.paso': layered('paso-suelto', 0.42, [
    {
      kind: 'knock',
      durationS: 0.3,
      gain: 1,
      hits: [
        [0, 1],
        [0.07, 0.45],
      ],
      modes: SOFT,
    },
    { kind: 'knock', durationS: 0.2, gain: 0.3, hits: [[0, 1]], modes: BOARD },
  ]),
  'intro.campanilla': clip('494565', 0.5, { lastsS: 2.5, fadeS: 0.8, fallback: 'campanilla' }),
  'intro.plof': clip('771698', 0.6, { lastsS: 2.2, fadeS: 0.2, fallback: FLUSH }),
  'intro.carta': clip('426816', 0.5, { lastsS: 1.2, fadeS: 0.2 }),
  'intro.portazo': clip('217787', 0.75, {
    // Antes del golpe trae más de un segundo de pomo.
    fromS: 1.27,
    lastsS: 0.65,
    fadeS: 0.25,
    fallback: 'portazo',
  }),
  /** La lluvia del final fallido: ruido grave que entra y se va. */
  'final.lluvia': layered('lluvia', 0.32, [
    {
      kind: 'noise',
      durationS: 7,
      gain: 1,
      cutoff: [
        [0, 1800],
        [7, 2600],
      ],
      q: 0.5,
      envelope: [
        [0, 0],
        [1, 1],
        [5.5, 0.9],
        [7, 0],
      ],
    },
  ]),
  'intro.pagina': clip('257702', 0.5, { lastsS: 1.2, fadeS: 0.2 }),
  'intro.libro': layered('libro-polvo', 0.55, [
    { kind: 'knock', durationS: 0.35, gain: 1, hits: [[0, 1]], modes: SOFT },
    {
      kind: 'noise',
      at: 0.05,
      durationS: 0.6,
      gain: 0.35,
      cutoff: [
        [0, 1500],
        [0.6, 500],
      ],
      q: 0.7,
      envelope: [
        [0, 0],
        [0.21, 1],
        [0.36, 0.5],
        [0.6, 0],
      ],
    },
  ]),
  // La tropa del espacio: el rodillo que dispara, el sartenazo y el escurridor.
  'tropa.tiro': layered('rodillo-laser', 0.09, [
    {
      kind: 'tone',
      durationS: 0.14,
      gain: 1,
      frequency: [
        [0, 1700],
        [0.14, 260],
      ],
      envelope: [
        [0, 1],
        [0.14, 0],
      ],
    },
  ]),
  'tropa.sarten': layered('sartenazo', 0.6, [
    { kind: 'knock', durationS: 0.6, gain: 1, hits: [[0, 1]], modes: PAN },
    { kind: 'knock', durationS: 0.12, gain: 0.5, hits: [[0, 1]], modes: SOFT },
  ]),
  'tropa.casco': layered('escurridor', 0.5, [
    {
      kind: 'knock',
      durationS: 0.7,
      gain: 1,
      hits: [
        [0, 1],
        [0.09, 0.35],
      ],
      modes: [
        [860, 0.22, 1],
        [1870, 0.16, 0.7],
        [3350, 0.09, 0.4],
      ],
    },
  ]),
  // Sus pasos al acercarse a oscuras: graves y pesados.
  'duelo.paso': layered('paso-jefe', 0.9, [
    {
      kind: 'knock',
      durationS: 1.2,
      gain: 1,
      hits: [[0, 1]],
      modes: [
        [48, 0.5, 1],
        [82, 0.3, 0.8],
        [150, 0.09, 0.5],
      ],
    },
  ]),
  // El jefe espacial respira como si le diera una calada al porro: crepita, coge aire y lo suelta, muy grave.
  'duelo.respira': layered('respira-calada', 0.85, [
    ...throughTube(0, 0.85, [460, 1055, 2045], [0.7, 0.8, 0.25], 1.1),
    {
      kind: 'knock',
      durationS: 0.95,
      gain: 0.42,
      hits: EMBERS,
      modes: [
        [1715, 0.007, 1],
        [2840, 0.005, 0.7],
      ],
    },
    ...throughTube(1, 1.2, [200, 475, 990], [1, 0.65, 0.18], 0.82),
  ]),
} as const satisfies Readonly<Record<string, RecordedSound>>;

export type RecordedName = keyof typeof RECORDED;
export const RECORDED_NAMES = Object.keys(RECORDED) as RecordedName[];

export const findRecorded = (name: string): RecordedSound | undefined =>
  Object.hasOwn(RECORDED, name) ? RECORDED[name as RecordedName] : undefined;

/** `.../467097__autor__titulo.wav` → `467097`. */
export const clipIdOf = (path: string): string | undefined => /(?:^|\/)(\d+)[^/]*$/.exec(path)?.[1];

/** Por debajo de esta parte de su punto más fuerte se considera silencio. */
const SILENCE = 0.04;
/** Se empieza un pelo antes, para no comerse el ataque del golpe. */
const LEAD_S = 0.01;

/** Desde dónde suena una grabación y cuánto se amplifica, para que todas queden parejas. */
export function clipWindow(
  samples: Float32Array,
  sampleRate: number,
  volume: number,
  lastsS = Infinity,
  fromS = 0,
): { startS: number; gain: number } {
  const peakOf = (from: number, to: number) => {
    let peak = 0;
    for (let i = from; i < to; i++) peak = Math.max(peak, Math.abs(samples[i]!));
    return peak;
  };
  const whole = peakOf(0, samples.length);
  if (whole === 0) return { startS: 0, gain: 0 };
  const from = Math.round(fromS * sampleRate);
  const first = samples.findIndex((value, i) => i >= from && Math.abs(value) > whole * SILENCE);
  const start = Math.max(0, first - Math.round(LEAD_S * sampleRate));
  const end = Math.min(samples.length, start + lastsS * sampleRate);
  return { startS: start / sampleRate, gain: volume / peakOf(start, end) };
}
