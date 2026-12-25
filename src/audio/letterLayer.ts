/**
 * Una capa de notas cortísimas, una por letra: la materia de las maneras B y C de decir una frase.
 * Cada nota es una onda (un pitido), dos resonancias (una «vocal» de juguete) o un soplo de ruido.
 */
import type { Rng } from '../core/rng';
import type { LayerBase } from './layers';
import type { Wave } from './voices';

export type NoteTimbre =
  | { readonly kind: 'wave'; readonly wave: Wave; readonly metal?: boolean }
  | { readonly kind: 'formants'; readonly formants: readonly [number, number] }
  | { readonly kind: 'noise'; readonly hz: number };

export interface Note {
  readonly atS: number;
  readonly durS: number;
  readonly hz: number;
  readonly endHz: number;
  readonly volume: number;
  readonly timbre: NoteTimbre;
}

export interface LettersLayer extends LayerBase {
  readonly kind: 'letters';
  readonly notes: readonly Note[];
  /** Filtro de paso banda sobre el conjunto: el timbre del personaje. */
  readonly filtro?: number;
}

/** Los armónicos más agudos que se suman en una resonancia. */
const TOP_HZ = 5000;
/** Anchura de cada resonancia, en Hz. */
const BANDWIDTH = 140;

/** Una vuelta de la onda; `turn` va de 0 a 1. */
function wave(kind: Wave, turn: number): number {
  switch (kind) {
    case 'sine':
      return Math.sin(2 * Math.PI * turn);
    case 'square':
      return turn < 0.5 ? 0.6 : -0.6;
    case 'sawtooth':
      return 2 * turn - 1;
    case 'triangle':
      return 1 - 4 * Math.abs(turn - 0.5);
  }
}

/** Lo que pesa cada armónico para que suene a esa «vocal». */
function harmonics(hz: number, formants: readonly number[]): number[] {
  const weights: number[] = [];
  for (let k = 1; k * hz <= TOP_HZ; k++) {
    let weight = 0.02;
    for (const formant of formants) weight += 1 / (1 + ((k * hz - formant) / BANDWIDTH) ** 2);
    weights.push(weight / Math.sqrt(k));
  }
  return weights;
}

/** Filtro de paso banda de dos polos (el mismo tipo que usa el navegador en la voz de siempre). */
function bandpass(samples: Float32Array, hz: number, q: number, sr: number): void {
  const w = (2 * Math.PI * Math.min(hz, sr * 0.45)) / sr;
  const alpha = Math.sin(w) / (2 * q);
  const a0 = 1 + alpha;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < samples.length; i++) {
    const x = samples[i]!;
    const y = (alpha * (x - x2) + 2 * Math.cos(w) * y1 - (1 - alpha) * y2) / a0;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    samples[i] = y;
  }
}

export function renderLetters(layer: LettersLayer, out: Float32Array, sr: number, rng: Rng): void {
  for (const note of layer.notes) {
    const start = Math.floor(note.atS * sr);
    const length = Math.min(out.length - start, Math.ceil(note.durS * sr));
    if (length <= 0) continue;
    const { timbre } = note;
    const body = new Float32Array(length);
    if (timbre.kind === 'noise') {
      for (let i = 0; i < length; i++) body[i] = rng.next() * 2 - 1;
      bandpass(body, timbre.hz, 2, sr);
    } else {
      const weights = timbre.kind === 'formants' ? harmonics(note.hz, timbre.formants) : [];
      const total = weights.reduce((sum, weight) => sum + weight, 0);
      let turn = 0;
      for (let i = 0; i < length; i++) {
        const hz = note.hz + ((note.endHz - note.hz) * i) / length;
        turn = (turn + hz / sr) % 1;
        if (timbre.kind === 'wave') {
          body[i] = wave(timbre.wave, turn);
          // Un segundo tono que no es armónico (2,76 veces): suena a cacharro de metal.
          if (timbre.metal) body[i]! += 0.35 * Math.sin((2 * Math.PI * 2.76 * note.hz * i) / sr);
        } else {
          let sum = 0;
          weights.forEach((weight, k) => (sum += weight * Math.sin(2 * Math.PI * (k + 1) * turn)));
          body[i] = sum / total;
        }
      }
    }
    const attack = Math.min(0.006 * sr, length * 0.3);
    const release = length * 0.35;
    for (let i = 0; i < length; i++) {
      const shape = Math.min(1, i / attack, (length - 1 - i) / release);
      out[start + i]! += body[i]! * shape * note.volume;
    }
  }
  if (layer.filtro) bandpass(out, layer.filtro, 1.2, sr);
}
