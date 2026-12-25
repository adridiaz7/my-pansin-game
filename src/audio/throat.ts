/**
 * La garganta: una boca simulada (Pink Trombone) que gime, estornuda o hace pedorretas.
 * Es el único archivo que importa la biblioteca.
 */
import { setSeed } from 'pink-trombone-mod/NoiseGenerator.js';
import { Synthesizer } from 'pink-trombone-mod/Synthesizer.js';
import type { Rng } from '../core/rng';
import { curveAt, type Curve, type LayerBase } from './layers';

export interface ThroatLayer extends LayerBase {
  readonly kind: 'throat';
  /** Tono de la voz, en Hz. */
  readonly pitch: Curve;
  /** De 0 (susurro) a 1 (voz apretada). */
  readonly tension: Curve;
  /** Abertura de los labios: 1,5 abiertos, 0 cerrados. */
  readonly lips?: Curve;
  /** La lengua, dónde y cuánto se aparta: entre las dos eligen la vocal. */
  readonly tongue?: { readonly position: Curve; readonly opening: Curve };
  /** De 0 a 1: cuánto sale por la nariz. */
  readonly nose?: Curve;
  /** Pedorreta: veces por segundo que se cierran los labios. */
  readonly lipFlap?: Curve;
}

/** Muestras entre un movimiento de la boca y el siguiente: 1,5 ms, para que quepa la pedorreta. */
const STEP = 64;
/** Lo que se descarta del principio: la voz arranca con un golpe que taparía el resto. */
const WARMUP_S = 0.15;
/** Los puntos que usa la biblioteca para los labios y para la lengua en reposo. */
const REST = { lips: 1.5, tonguePosition: 12.9, tongueOpening: 2.43 };

/** Cerrarlos del todo tantas veces por segundo desestabiliza la simulación y se dispara. */
const MIN_FLAP_OPENING = 0.06;

/** Lo que la biblioteca llena con `Math.random()` y aquí se cambia por ruido con semilla. */
interface NoiseSources {
  glottis: { aspirationNoiseSource: () => number };
  tract: { fricationNoiseSource: () => number };
}

export function renderThroat(layer: ThroatLayer, out: Float32Array, sr: number, rng: Rng): void {
  // Su vibrato usa una tabla global: sin esto dependería de la hora.
  setSeed(1 + Math.floor(rng.next() * 65_000));
  const synth = new Synthesizer(sr);
  const { glottis, tract, tractShaper } = synth;
  const sources = synth as unknown as NoiseSources;
  sources.glottis.aspirationNoiseSource = softNoise(rng);
  sources.tract.fricationNoiseSource = softNoise(rng);
  // Sin esto, el tono pasea solo y no obedece a la curva.
  glottis.autoWobble = false;

  let flapPhase = 0;
  const discarded = new Float32Array(STEP);
  const warmup = Math.ceil((WARMUP_S * sr) / STEP) * STEP;
  for (let start = -warmup; start < out.length; start += STEP) {
    const time = Math.max(0, start / sr);
    glottis.targetFrequency = curveAt(layer.pitch, time);
    glottis.targetTenseness = curveAt(layer.tension, time);
    tractShaper.velumTarget = 0.01 + 0.39 * (layer.nose ? curveAt(layer.nose, time) : 0);
    tractShaper.tongueIndex = layer.tongue
      ? curveAt(layer.tongue.position, time)
      : REST.tonguePosition;
    tractShaper.tongueDiameter = layer.tongue
      ? curveAt(layer.tongue.opening, time)
      : REST.tongueOpening;
    let lips = layer.lips ? curveAt(layer.lips, time) : REST.lips;
    if (layer.lipFlap) {
      flapPhase += (2 * Math.PI * curveAt(layer.lipFlap, time) * STEP) / sr;
      lips = Math.max(MIN_FLAP_OPENING, lips * Math.sin(flapPhase));
    }
    for (let i = 0; i < tract.n; i++) {
      const isLip = i >= tract.lipStart;
      const target = isLip ? Math.min(lips, REST.lips) : tractShaper.getRestDiameter(i);
      tractShaper.targetDiameter[i] = target;
      // Los labios de la pedorreta van más deprisa de lo que la biblioteca deja mover la boca.
      if (isLip && layer.lipFlap) tract.diameter[i] = target;
    }
    synth.synthesize(
      start < 0 ? discarded : out.subarray(start, Math.min(start + STEP, out.length)),
    );
  }
}

/** Ruido suavizado, parecido al de la biblioteca. */
function softNoise(rng: Rng): () => number {
  let last = 0;
  return () => {
    last += 0.25 * (rng.next() * 2 - 1 - last);
    return last;
  };
}
