/**
 * Decir una frase de tres maneras, para que el autor elija en `mesa-voces.html`:
 *  A. la garganta simulada articula sus sílabas; B. un sonido por letra; C. un pitido por letra.
 * Puro: da los datos del sonido (no lo calcula) y cuándo suena cada trozo del texto.
 * Todavía no lo usa el juego.
 */
import { createRng, type Rng } from '../core/rng';
import type { Layer, LayeredSound } from './layers';
import type { Note, NoteTimbre } from './letterLayer';
import type { SpeechStyle } from './speechStyles';
import { planPhrase, type Consonant, type Pause, type TextSyllable, type Vowel } from './syllables';
import type { Mood } from './voices';

export type Manner = 'A' | 'B' | 'C';
export const MANNERS: readonly Manner[] = ['A', 'B', 'C'];

/** Retoques del autor: multiplican lo del personaje. */
export interface VoiceSettings {
  readonly velocidad: number;
  readonly tono: number;
}
const NO_CHANGE: VoiceSettings = { velocidad: 1, tono: 1 };

/** Desde qué segundo suena el trozo [from, to) del texto. */
export interface Mark {
  readonly atS: number;
  readonly from: number;
  readonly to: number;
}

export interface SpokenText {
  readonly sound: LayeredSound;
  readonly marks: readonly Mark[];
  /** Sílabas (A) o letras (B y C) dichas. */
  readonly units: number;
  /** Segundos hablando, sin contar las pausas. */
  readonly speechS: number;
  /** Segundos de principio a fin, sin la cola del eco. */
  readonly totalS: number;
  /** Tono base que se ha usado. */
  readonly hz: number;
}

const MOOD: Readonly<
  Record<Mood, { rate: number; pitch: number; volume: number; tension: number }>
> = {
  tranquilo: { rate: 1, pitch: 1, volume: 0.55, tension: 0 },
  alterado: { rate: 1.2, pitch: 1.1, volume: 0.65, tension: 0.08 },
  enfadado: { rate: 1.05, pitch: 0.84, volume: 0.75, tension: 0.22 },
};

/** Segundos de pausa a 7,5 sílabas por segundo. */
const PAUSE_S: Readonly<Record<Pause, number>> = {
  ninguna: 0,
  palabra: 0,
  coma: 0.13,
  punto: 0.26,
  suspensivos: 0.42,
};
const REFERENCE_RATE = 7.5;

interface Timed {
  readonly part: TextSyllable;
  readonly startS: number;
  readonly durS: number;
  readonly hz: number;
  readonly endHz: number;
  readonly volume: number;
}

function timeSyllables(
  plan: readonly TextSyllable[],
  rate: number,
  hz: number,
  variation: number,
  rng: Rng,
): Timed[] {
  let t = 0;
  return plan.map((part) => {
    const durS = ((part.stressed ? 1.18 : 0.9) * part.stretch) / rate;
    const pitch = hz * part.pitch * (1 + (rng.next() * 2 - 1) * variation * 0.18);
    const timed = {
      part,
      startS: t,
      durS,
      hz: pitch,
      endHz: pitch * part.slide,
      volume: (part.stressed ? 0.8 : 0.66) * (part.emphasis ? 1.25 : 1),
    };
    t += durS + (PAUSE_S[part.pause] * REFERENCE_RATE) / rate;
    return timed;
  });
}

const endOf = (timed: readonly Timed[]) => {
  const last = timed.at(-1);
  return last ? last.startS + last.durS : 0;
};

/** Entre estas dos sílabas no se respira. */
const joined = (pause: Pause) => pause === 'ninguna' || pause === 'palabra';

// --- A: la garganta ----------------------------------------------------------------------------

type Points = [number, number][];

/** Lengua (dónde y cuánto se aparta) y labios de cada vocal. */
const VOWEL_SHAPE: Readonly<Record<Vowel, { index: number; opening: number; lips: number }>> = {
  a: { index: 13, opening: 3, lips: 1.5 },
  e: { index: 22, opening: 2.55, lips: 1.3 },
  i: { index: 28, opening: 2.05, lips: 1.1 },
  o: { index: 15, opening: 2.1, lips: 0.75 },
  u: { index: 22, opening: 2.05, lips: 0.5 },
};

/** Cómo se hace una consonante: dónde se cierra, cuánto suena mientras tanto y si sopla. */
interface Articulation {
  /** Punto del paladar que se estrecha, y cuánto queda abierto. */
  readonly place?: number;
  readonly gap?: number;
  /** Abertura de los labios, si es de labios. */
  readonly lips?: number;
  /** Volumen de la voz mientras dura, sobre 1. */
  readonly voice: number;
  /** Cuánto dura respecto a una consonante normal. */
  readonly length?: number;
  readonly nasal?: boolean;
  /** Ruido aparte: centro en Hz y fuerza. */
  readonly hiss?: readonly [hz: number, force: number];
  /** Cortes rápidos (la r). */
  readonly taps?: number;
}

const CONSONANTS: Readonly<Record<Consonant, Articulation>> = {
  p: { lips: 0.1, voice: 0 },
  b: { lips: 0.15, voice: 0.25 },
  m: { lips: 0.1, voice: 0.55, nasal: true, length: 1.2 },
  f: { lips: 0.3, voice: 0.05, hiss: [4200, 0.35], length: 1.3 },
  t: { place: 36, gap: 0.15, voice: 0, hiss: [3800, 0.25] },
  d: { place: 36, gap: 0.3, voice: 0.35 },
  n: { place: 36, gap: 0.15, voice: 0.55, nasal: true },
  s: { place: 34, gap: 0.55, voice: 0.04, hiss: [6200, 1], length: 1.4 },
  l: { place: 35, gap: 0.45, voice: 0.6 },
  r: { place: 35, gap: 0.3, voice: 0.7, taps: 1 },
  rr: { place: 35, gap: 0.3, voice: 0.75, taps: 3, length: 1.6 },
  ch: { place: 31, gap: 0.3, voice: 0, hiss: [3000, 0.9], length: 1.4 },
  ñ: { place: 29, gap: 0.2, voice: 0.55, nasal: true, length: 1.2 },
  y: { place: 29, gap: 0.6, voice: 0.65 },
  k: { place: 22, gap: 0.12, voice: 0, hiss: [1900, 0.3] },
  g: { place: 22, gap: 0.3, voice: 0.3 },
  j: { place: 23, gap: 0.5, voice: 0.05, hiss: [1500, 0.7], length: 1.3 },
  w: { lips: 0.4, voice: 0.7 },
};

const OPEN = 1.5;

/** Las curvas de la boca durante toda la frase. */
function mouthCurves(timed: readonly Timed[], style: SpeechStyle) {
  const nose = style.mouth.nariz ?? 0;
  const open = style.mouth.abertura ?? 1;
  const pitch: Points = [];
  const envelope: Points = [[0, 0]];
  const position: Points = [];
  const opening: Points = [];
  const lips: Points = [[0, OPEN]];
  const place: Points = [];
  const gap: Points = [[0, OPEN]];
  const velum: Points = [[0, nose]];
  const flap: Points = [[0, 0]];
  const noise: Points = [[0, 0]];
  const noiseHz: Points = [[0, 4000]];
  const hiss = (from: number, to: number, [hz, force]: readonly [number, number]) => {
    const ramp = Math.min(0.012, (to - from) / 3);
    noiseHz.push([from, hz], [to, hz]);
    noise.push([from, 0], [from + ramp, force], [to - ramp, force], [to, 0]);
  };

  timed.forEach(({ part, startS, durS, hz, endHz, volume }, i) => {
    const end = startS + durS;
    const onset = part.onset ? CONSONANTS[part.onset] : undefined;
    const coda = part.coda ? CONSONANTS[part.coda] : undefined;
    // Lo que dura la consonante; sin vocal («Zzz»), casi todo.
    let consonant = Math.min(0.015, durS / 4);
    if (onset) consonant = Math.min(durS * 0.4, durS * 0.3 * (onset.length ?? 1));
    if (part.hum) consonant = durS * 0.85;
    const vowelAt = startS + consonant;
    const release = vowelAt - Math.min(0.012, consonant / 3);
    const codaAt = coda ? end - Math.min(durS * 0.28, 0.06) : end;
    const previous = timed[i - 1]?.part.pause;
    const afterPause = previous === undefined || !joined(previous);
    const stops = !joined(part.pause) || i === timed.length - 1;

    pitch.push([startS, hz], [end, endHz]);

    // La consonante del principio.
    if (onset) {
      if (onset.lips !== undefined) lips.push([startS, onset.lips], [release, onset.lips]);
      if (onset.place !== undefined) {
        place.push([startS, onset.place], [vowelAt, onset.place]);
        gap.push([startS, onset.gap!], [release, onset.gap!], [vowelAt, OPEN]);
      }
      if (onset.nasal) velum.push([startS, 1], [release, 1], [vowelAt, nose]);
      if (onset.hiss) {
        // Una oclusiva sopla al soltarse; una silbante, todo el rato.
        const burst = onset.voice === 0 && onset.hiss[1] < 0.5;
        hiss(burst ? release : startS, burst ? vowelAt + 0.008 : vowelAt, onset.hiss);
      }
    }

    // La lengua va a la vocal; en un diptongo se desliza de una a otra.
    const span = codaAt - vowelAt;
    part.vowels.forEach((vowel, n) => {
      const shape = VOWEL_SHAPE[vowel];
      for (const point of [n, n + 0.6]) {
        const at = vowelAt + (span * point) / part.vowels.length;
        position.push([at, shape.index]);
        opening.push([at, shape.opening]);
        lips.push([at, 0.12 + (shape.lips - 0.12) * open]);
      }
    });

    // El volumen: la consonante, la vocal y la final.
    if (onset?.taps) {
      for (let tap = 0; tap < onset.taps; tap++) {
        const slot = consonant / onset.taps;
        const at = startS + slot * tap;
        envelope.push([at, volume * 0.8], [at + slot * 0.5, volume * 0.12]);
      }
    } else if (onset) {
      envelope.push([startS, volume * onset.voice], [release, volume * onset.voice]);
    } else {
      envelope.push([startS, afterPause ? 0 : volume * 0.6]);
    }
    if (part.hum) {
      // Sin vocal: se sostiene la consonante de principio a fin.
      envelope.push([end - 0.03, volume * Math.max(0.2, onset?.voice ?? 0.5)], [end, 0]);
    } else {
      envelope.push([vowelAt + 0.006, volume], [codaAt, volume * 0.92]);
      if (coda) {
        const soft = volume * Math.max(0.15, coda.voice);
        envelope.push([codaAt + 0.012, soft], [end - (stops ? 0.02 : 0), soft]);
        if (coda.place !== undefined) {
          place.push([codaAt, coda.place], [end, coda.place]);
          gap.push([codaAt, OPEN], [codaAt + 0.015, coda.gap!], [end, coda.gap!]);
        }
        if (coda.lips !== undefined) lips.push([codaAt + 0.015, coda.lips], [end, coda.lips]);
        if (coda.nasal) velum.push([codaAt - 0.02, nose], [codaAt, 1], [end, 1]);
        if (coda.hiss) hiss(codaAt, end, coda.hiss);
      }
      envelope.push([end, stops ? 0 : volume * (coda ? coda.voice : 0.7)]);
    }

    // El resoplido: solo al arrancar y al rematar cada frase, para que se entienda lo demás.
    const rate = style.mouth.pedorreta;
    if (rate && (afterPause || stops)) {
      flap.push([startS, 0], [startS, rate], [vowelAt + 0.04, rate], [vowelAt + 0.04, 0]);
    }
  });
  return { pitch, envelope, position, opening, lips, place, gap, velum, flap, noise, noiseHz };
}

function throatLayers(timed: readonly Timed[], style: SpeechStyle, mood: Mood): Layer[] {
  const c = mouthCurves(timed, style);
  const durationS = endOf(timed);
  const tension = Math.min(1, style.mouth.tension + MOOD[mood].tension);
  const { coros } = style.voice;
  const layers: Layer[] = [];
  for (let coro = 0; coro < coros; coro++) {
    // Cada voz del coro llega un poco tarde y algo desafinada.
    const detune = 1 + (coro - (coros - 1) / 2) * 0.05;
    layers.push({
      kind: 'throat',
      at: coro * 0.018,
      durationS,
      gain: 0.8 / Math.sqrt(coros),
      quick: true,
      pitch: c.pitch.map(([at, hz]) => [at, hz * detune] as const),
      tension: [[0, tension]],
      lips: c.lips,
      tongue: { position: c.position, opening: c.opening },
      nose: c.velum,
      ...(c.place.length > 0 ? { constriction: { index: c.place, diameter: c.gap } } : {}),
      ...(style.mouth.pedorreta ? { lipFlap: c.flap } : {}),
      envelope: c.envelope,
    });
  }
  const force = Math.max(...c.noise.map(([, value]) => value));
  if (force > 0) {
    layers.push({
      kind: 'noise',
      durationS,
      gain: 0.3 * force,
      cutoff: c.noiseHz,
      q: 1.6,
      envelope: c.noise,
    });
  }
  return layers;
}

// --- B y C: una nota por letra -----------------------------------------------------------------

/** Las dos resonancias de cada vocal en una voz pequeña y aguda. */
const FORMANTS: Readonly<Record<Vowel, readonly [number, number]>> = {
  a: [1000, 1600],
  e: [650, 2400],
  i: [400, 3000],
  o: [620, 1050],
  u: [420, 850],
};
const HISSES: Readonly<Record<string, number>> = {
  s: 6500,
  z: 6000,
  c: 5500,
  x: 5000,
  f: 4500,
  j: 2000,
  t: 4000,
  k: 2200,
  q: 2200,
  p: 1100,
};
const VOWEL_LETTERS: Readonly<Record<string, Vowel>> = {
  a: 'a',
  á: 'a',
  e: 'e',
  é: 'e',
  i: 'i',
  í: 'i',
  y: 'i',
  o: 'o',
  ó: 'o',
  u: 'u',
  ú: 'u',
  ü: 'u',
};
/** En B y C, letras por cada sílaba de la velocidad del personaje. */
const LETTERS_PER_SYLLABLE = 2.2;

function letterTimbre(letter: string): NoteTimbre {
  const vowel = VOWEL_LETTERS[letter];
  if (vowel) return { kind: 'formants', formants: FORMANTS[vowel] };
  const hiss = HISSES[letter];
  if (hiss) return { kind: 'noise', hz: hiss };
  return { kind: 'formants', formants: 'mnñ'.includes(letter) ? [320, 1100] : [450, 1700] };
}

function letterNotes(
  text: string,
  plan: readonly TextSyllable[],
  rate: number,
  hz: number,
  variation: number,
  timbreOf: (letter: string) => NoteTimbre,
  rng: Rng,
) {
  const step = 1 / (rate * LETTERS_PER_SYLLABLE);
  const notes: Note[] = [];
  const marks: Mark[] = [];
  let t = 0;
  let previousFrom = -1;
  for (const part of plan) {
    // Las sílabas de una cifra comparten sitio en el texto: es una sola nota.
    if (part.from === previousFrom) continue;
    previousFrom = part.from;
    // La h es muda.
    const letters = [...text.slice(part.from, part.to)].flatMap((letter, i) =>
      letter.toLowerCase() === 'h' ? [] : [{ letter: letter.toLowerCase(), at: part.from + i }],
    );
    letters.forEach(({ letter, at }, i) => {
      const last = i === letters.length - 1;
      const pitch = hz * part.pitch * (1 + (rng.next() * 2 - 1) * variation * 0.35);
      notes.push({
        atS: t,
        durS: step * ('ptkcq'.includes(letter) ? 0.5 : 0.92),
        hz: pitch,
        endHz: pitch * (last ? part.slide : 1),
        volume: (part.emphasis ? 1 : 0.8) * (letter in VOWEL_LETTERS ? 1 : 0.6),
        timbre: timbreOf(letter),
      });
      marks.push({ atS: t, from: at, to: at + 1 });
      t += step;
    });
    t += part.pause === 'palabra' ? step * 0.6 : (PAUSE_S[part.pause] * REFERENCE_RATE) / rate;
  }
  return { notes, marks, speechS: notes.length * step };
}

// --- Las tres ----------------------------------------------------------------------------------

export function speakText(
  style: SpeechStyle,
  manner: Manner,
  text: string,
  mood: Mood,
  settings: VoiceSettings = NO_CHANGE,
): SpokenText {
  const { voice } = style;
  // La semilla es la propia frase: siempre la dice igual, como si fuera una grabación.
  const seed = `${voice.id}/${manner}/${mood}/${text}`;
  const rng = createRng(seed);
  const rate = style.rate * MOOD[mood].rate * settings.velocidad;
  // A usa el tono de su garganta; B es aguda siempre; C, el de su pitido.
  let base = style.tono;
  if (manner === 'B') base = Math.min(900, Math.max(320, style.tono * 2));
  if (manner === 'C') base = voice.tono;
  const hz = base * MOOD[mood].pitch * settings.tono;
  const plan = planPhrase(text);

  let layers: Layer[] = [];
  let marks: readonly Mark[] = [];
  let units = 0;
  let speechS = 0;
  let totalS = 0;
  if (plan.length > 0 && manner === 'A') {
    const timed = timeSyllables(plan, rate, hz, voice.variacion, rng);
    layers = throatLayers(timed, style, mood);
    marks = timed.map(({ startS, part }) => ({ atS: startS, from: part.from, to: part.to }));
    units = timed.length;
    speechS = timed.reduce((sum, { durS }) => sum + durS, 0);
    totalS = endOf(timed);
  } else if (plan.length > 0) {
    const timbre: (letter: string) => NoteTimbre =
      manner === 'B'
        ? letterTimbre
        : () => ({ kind: 'wave', wave: voice.onda, metal: voice.efecto === 'metalico' });
    const letters = letterNotes(text, plan, rate, hz, voice.variacion, timbre, rng);
    const last = letters.notes.at(-1);
    totalS = last ? last.atS + last.durS : 0;
    marks = letters.marks;
    units = letters.notes.length;
    speechS = letters.speechS;
    layers = [
      {
        kind: 'letters',
        durationS: totalS,
        gain: 0.8,
        notes: letters.notes,
        ...(manner === 'C' ? { filtro: voice.filtro * settings.tono } : {}),
      },
    ];
  }

  let echo: LayeredSound['echo'];
  if (voice.efecto === 'eco') echo = { delayS: 0.18, feedback: 0.35 * (voice.eco ?? 1) };
  // Un eco cortísimo colorea la voz como si saliera de una lata.
  else if (voice.efecto === 'metalico' && manner !== 'C') echo = { delayS: 0.007, feedback: 0.5 };
  const shout = plan.some((part) => part.emphasis);
  return {
    sound: {
      seed,
      volume: Math.min(0.9, MOOD[mood].volume * (shout ? 1.2 : 1)),
      layers,
      ...(echo ? { echo } : {}),
    },
    marks,
    units,
    speechS,
    totalS,
    hz,
  };
}
