/**
 * Sonidos por capas: varias piezas sencillas sumadas (un golpe, ruido filtrado, burbujas...).
 * ZzFX da un único sonido por efecto; aquí un portazo puede ser golpe + madera + cacharros.
 *
 * Son datos puros y se calculan a muestras, sin navegador: se pueden probar en Node. El azar sale
 * del RNG con semilla, así que la misma receta suena siempre igual.
 */
import { createRng, type Rng } from '../core/rng';
import { renderLetters, type LettersLayer } from './letterLayer';
import { renderThroat, type ThroatLayer } from './throat';

/** Puntos [segundo, valor] unidos por rectas. Los segundos cuentan desde que empieza la capa. */
export type Curve = readonly (readonly [number, number])[];

/** Resonancia de un objeto: frecuencia en Hz, segundos que tarda en apagarse y peso. */
export type Mode = readonly [frequency: number, decayS: number, weight: number];

export interface LayerBase {
  /** Segundo en que entra. */
  readonly at?: number;
  readonly durationS: number;
  /** Peso en la mezcla, de 0 a 1. Cada capa se iguala antes, así que se pueden comparar. */
  readonly gain: number;
  /** Volumen a lo largo de la capa. Sin ella, constante. */
  readonly envelope?: Curve;
}

/** Un tono que puede deslizarse: golpes graves, silbidos. */
export interface ToneLayer extends LayerBase {
  readonly kind: 'tone';
  readonly frequency: Curve;
}

/** Ruido por un filtro que se mueve: aire, salpicaduras, siseos. */
export interface NoiseLayer extends LayerBase {
  readonly kind: 'noise';
  /** Centro del filtro, en Hz. */
  readonly cutoff: Curve;
  /** Cuanto más alto, más estrecho y más silbante. */
  readonly q: number;
}

/** Algo blando que se abre y se cierra muchas veces por segundo. La base de un pedo. */
export interface FlapLayer extends LayerBase {
  readonly kind: 'flap';
  /** Aleteos por segundo. */
  readonly rate: Curve;
  /** De 0 a 1: lo irregular que es cada aleteo. Con 0 suena a motor. */
  readonly jitter: number;
  readonly modes: readonly Mode[];
}

/** Burbujas sueltas en momentos al azar. */
export interface BubblesLayer extends LayerBase {
  readonly kind: 'bubbles';
  readonly perSecond: number;
  readonly minHz: number;
  readonly maxHz: number;
}

/** Golpe a un objeto: suenan sus resonancias. Con varios golpes, traquetea. */
export interface KnockLayer extends LayerBase {
  readonly kind: 'knock';
  /** [segundo, fuerza] de cada golpe. */
  readonly hits: Curve;
  readonly modes: readonly Mode[];
}

export type Layer =
  ToneLayer | NoiseLayer | FlapLayer | BubblesLayer | KnockLayer | ThroatLayer | LettersLayer;

export interface LayeredSound {
  readonly seed: string;
  /** Volumen máximo del resultado, de 0 a 1. */
  readonly volume: number;
  readonly layers: readonly Layer[];
  readonly echo?: { readonly delayS: number; readonly feedback: number };
}

export function curveAt(curve: Curve, time: number): number {
  const first = curve[0];
  if (!first) throw new RangeError('La curva no tiene puntos');
  let [fromTime, fromValue] = first;
  if (time <= fromTime) return fromValue;
  for (const [toTime, toValue] of curve) {
    if (time < toTime) {
      return fromValue + ((toValue - fromValue) * (time - fromTime)) / (toTime - fromTime);
    }
    [fromTime, fromValue] = [toTime, toValue];
  }
  return fromValue;
}

/** Suma a `out` las resonancias de un golpe dado en la muestra `start`. */
function strike(
  out: Float32Array,
  start: number,
  force: number,
  modes: readonly Mode[],
  sr: number,
) {
  for (const [frequency, decayS, weight] of modes) {
    const step = (2 * Math.PI * frequency) / sr;
    // Pasadas siete constantes de tiempo ya no se oye.
    const length = Math.min(out.length - start, Math.ceil(decayS * 7 * sr));
    for (let i = 0; i < length; i++) {
      out[start + i]! += force * weight * Math.exp(-i / (decayS * sr)) * Math.sin(step * i);
    }
  }
}

function renderTone(layer: ToneLayer, out: Float32Array, sr: number): void {
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    phase += (2 * Math.PI * curveAt(layer.frequency, i / sr)) / sr;
    out[i] = Math.sin(phase);
  }
}

/** Filtro de paso banda de variables de estado: aguanta que la frecuencia cambie en marcha. */
function renderNoise(layer: NoiseLayer, out: Float32Array, sr: number, rng: Rng): void {
  let low = 0;
  let band = 0;
  for (let i = 0; i < out.length; i++) {
    const g = Math.tan((Math.PI * Math.min(curveAt(layer.cutoff, i / sr), sr * 0.45)) / sr);
    const k = 1 / layer.q;
    const high = (rng.next() * 2 - 1 - low - (g + k) * band) / (1 + g * (g + k));
    const nextBand = band + g * high;
    low += 2 * g * nextBand;
    band = nextBand + g * high;
    out[i] = nextBand;
  }
}

function renderFlap(layer: FlapLayer, out: Float32Array, sr: number, rng: Rng): void {
  const wobble = () => 1 + (rng.next() * 2 - 1) * layer.jitter;
  let time = 0;
  while (time < layer.durationS) {
    strike(out, Math.floor(time * sr), wobble(), layer.modes, sr);
    time += wobble() / curveAt(layer.rate, time);
  }
}

function renderBubbles(layer: BubblesLayer, out: Float32Array, sr: number, rng: Rng): void {
  const count = Math.round(layer.perSecond * layer.durationS);
  for (let n = 0; n < count; n++) {
    const start = Math.floor(rng.next() * out.length);
    const frequency = layer.minHz * (layer.maxHz / layer.minHz) ** rng.next();
    // Las grandes suenan más graves y duran más.
    const decayS = 12 / frequency;
    const force = 0.4 + 0.6 * rng.next();
    let phase = 0;
    const length = Math.min(out.length - start, Math.ceil(decayS * 7 * sr));
    for (let i = 0; i < length; i++) {
      const age = i / (decayS * sr);
      // Al cerrarse sube de tono: eso es lo que suena a «blup».
      phase += (2 * Math.PI * frequency * (1 + 0.35 * age)) / sr;
      out[start + i]! += force * Math.exp(-age) * Math.sin(phase);
    }
  }
}

function renderLayer(layer: Layer, sr: number, seed: string): Float32Array {
  const out = new Float32Array(Math.ceil(layer.durationS * sr));
  const rng = createRng(seed);
  switch (layer.kind) {
    case 'tone':
      renderTone(layer, out, sr);
      break;
    case 'noise':
      renderNoise(layer, out, sr, rng);
      break;
    case 'flap':
      renderFlap(layer, out, sr, rng);
      break;
    case 'bubbles':
      renderBubbles(layer, out, sr, rng);
      break;
    case 'knock':
      for (const [time, force] of layer.hits) {
        strike(out, Math.floor(time * sr), force, layer.modes, sr);
      }
      break;
    case 'letters':
      renderLetters(layer, out, sr, rng);
      break;
    case 'throat':
      renderThroat(layer, out, sr, rng);
      break;
  }
  const fade = Math.min(out.length, Math.ceil(0.004 * sr));
  for (let i = 0; i < out.length; i++) {
    // El final se apaga en 4 ms: cortar una onda a medias hace un chasquido.
    const ending = Math.min(1, (out.length - 1 - i) / fade);
    out[i]! *= (layer.envelope ? curveAt(layer.envelope, i / sr) : 1) * ending;
  }
  return out;
}

/** Deja el pico en `target`. El silencio se queda como está. */
function normalize(samples: Float32Array, target: number): void {
  let peak = 0;
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
  if (peak === 0) return;
  for (let i = 0; i < samples.length; i++) samples[i]! *= target / peak;
}

/** Repeticiones del eco que se llegan a oír. */
const ECHO_REPEATS = 4;

/** Las muestras de un sonido (mono). */
export function renderLayers(sound: LayeredSound, sampleRate: number): Float32Array<ArrayBuffer> {
  const { layers, echo, seed, volume } = sound;
  const drySeconds = Math.max(0, ...layers.map((layer) => (layer.at ?? 0) + layer.durationS));
  const tailSeconds = echo ? echo.delayS * ECHO_REPEATS : 0;
  const mix = new Float32Array(Math.ceil((drySeconds + tailSeconds) * sampleRate));

  layers.forEach((layer, index) => {
    const samples = renderLayer(layer, sampleRate, `${seed}/${index}`);
    normalize(samples, layer.gain);
    const start = Math.floor((layer.at ?? 0) * sampleRate);
    const length = Math.min(samples.length, mix.length - start);
    for (let i = 0; i < length; i++) mix[start + i]! += samples[i]!;
  });

  if (echo) {
    const delay = Math.round(echo.delayS * sampleRate);
    for (let i = delay; i < mix.length; i++) mix[i]! += mix[i - delay]! * echo.feedback;
  }
  // Redondea los picos donde coinciden varias capas, en vez de bajar todo el sonido por ellos.
  for (let i = 0; i < mix.length; i++) mix[i] = Math.tanh(mix[i]! * 1.3);
  normalize(mix, volume);
  const fade = Math.min(mix.length, Math.ceil(0.02 * sampleRate));
  for (let i = 0; i < fade; i++) mix[mix.length - 1 - i]! *= i / fade;
  return mix;
}
