/**
 * Reproducción en el navegador: efectos (ZzFX) y balbuceo (Web Audio). Es la única parte de
 * `src/audio` que toca el contexto de audio. Lo usa la mesa de sonidos y, más adelante,
 * la presentación del juego.
 */
import { createRng } from '../core/rng';
import { renderLayers } from './layers';
import type { HeldSound } from './gameAudio';
import { loudness, mixGain, type SoundRole } from './mix';
import { throatBabble } from './throatBabble';
import type { SfxVariant } from './sfx';
import { SAMPLE_RATE, contextoAudio, renderSamples } from './zzfxRender';
import { type Mood, type Syllable, type VoiceProposal } from './voices';

/** Volumen general por defecto: prudente, para no asustar al empezar. */
export const VOLUMEN_INICIAL = 0.3;

let salida: GainNode | undefined;
const activos = new Set<AudioScheduledSourceNode>();
const bufferes = new Map<string, AudioBuffer>();

/** El contexto, reanudado. Los navegadores lo suspenden hasta el primer gesto del usuario. */
export async function activarAudio(): Promise<AudioContext> {
  const ctx = contextoAudio();
  if (ctx.state !== 'running') await ctx.resume();
  return ctx;
}

/** Nodo de volumen general, conectado a la salida del navegador. */
export function salidaGeneral(): GainNode {
  if (!salida) {
    const ctx = contextoAudio();
    salida = ctx.createGain();
    salida.gain.value = VOLUMEN_INICIAL;
    // Un limitador al final: si coinciden varios sonidos fuertes, los aprieta en vez de que chasquen.
    const limitador = ctx.createDynamicsCompressor();
    limitador.threshold.value = -4;
    limitador.knee.value = 3;
    limitador.ratio.value = 14;
    limitador.attack.value = 0.002;
    limitador.release.value = 0.12;
    salida.connect(limitador).connect(ctx.destination);
  }
  return salida;
}

/** Ajusta el volumen general (0 a 1). */
export function ajustarVolumen(valor: number): void {
  salidaGeneral().gain.value = Math.min(1, Math.max(0, valor));
}

/** Corta todo lo que esté sonando ahora mismo. */
export function pararTodo(): void {
  for (const nodo of activos) {
    try {
      nodo.stop();
    } catch {
      // Ya estaba parado: no pasa nada.
    }
  }
  activos.clear();
}

function registrar(nodo: AudioScheduledSourceNode): void {
  activos.add(nodo);
  nodo.onended = () => activos.delete(nodo);
}

const sonoridades = new WeakMap<AudioBuffer, number>();

/** Lo que le toca por su papel; `gain`, lo que ya se le aplica. Cada buffer se mide una vez. */
export function volumenDe(buffer: AudioBuffer, role: SoundRole, gain = 1): number {
  let medida = sonoridades.get(buffer);
  if (medida === undefined) {
    medida = loudness(buffer.getChannelData(0), buffer.sampleRate);
    sonoridades.set(buffer, medida);
  }
  return gain * mixGain(role, medida * gain);
}

/** Buffer de un efecto, generado una vez y guardado. */
function bufferDe(ctx: AudioContext, variante: SfxVariant): AudioBuffer {
  const guardado = bufferes.get(variante.id);
  if (guardado) return guardado;
  const muestras = renderSamples(variante.params);
  const buffer = ctx.createBuffer(1, muestras.length, SAMPLE_RATE);
  buffer.copyToChannel(muestras, 0);
  bufferes.set(variante.id, buffer);
  return buffer;
}

/**
 * Suena una variante. `rate` es la velocidad de reproducción: la variación de tono de los
 * sonidos repetitivos (`pitchVariation(rng)`); con 1 suena tal cual. `retrasoS`: cuánto espera.
 */
export function reproducirVariante(
  variante: SfxVariant,
  rate = 1,
  retrasoS = 0,
  role: SoundRole = 'scene',
): void {
  const ctx = contextoAudio();
  const fuente = ctx.createBufferSource();
  fuente.buffer = bufferDe(ctx, variante);
  fuente.playbackRate.value = rate;
  const volumen = ctx.createGain();
  volumen.gain.value = volumenDe(fuente.buffer, role);
  fuente.connect(volumen).connect(salidaGeneral());
  registrar(fuente);
  fuente.start(ctx.currentTime + retrasoS);
}

/** Lo que tarda en entrar y en apagarse un sonido mantenido: cortarlo en seco hace un chasquido. */
const HOLD_FADE_S = 0.05;

/** Repite un buffer entero sin parar. */
function mantener(buffer: AudioBuffer, gain = 1): HeldSound {
  const ctx = contextoAudio();
  const fuente = ctx.createBufferSource();
  fuente.buffer = buffer;
  fuente.loop = true;
  const volumen = ctx.createGain();
  volumen.gain.setValueAtTime(0, ctx.currentTime);
  volumen.gain.linearRampToValueAtTime(gain, ctx.currentTime + HOLD_FADE_S);
  fuente.connect(volumen).connect(salidaGeneral());
  registrar(fuente);
  fuente.start();
  return {
    setRate(rate) {
      fuente.playbackRate.value = rate;
    },
    stop() {
      volumen.gain.cancelScheduledValues(ctx.currentTime);
      volumen.gain.setTargetAtTime(0, ctx.currentTime, HOLD_FADE_S / 3);
      fuente.stop(ctx.currentTime + HOLD_FADE_S);
    },
  };
}

export const mantenerVariante = (variante: SfxVariant): HeldSound => {
  const buffer = bufferDe(contextoAudio(), variante);
  return mantener(buffer, volumenDe(buffer, 'action'));
};
export const mantenerBuffer = mantener;

/** Cómo suena un trozo de un buffer. */
export interface BufferCut {
  readonly gain: number;
  readonly startS: number;
  readonly lastsS: number;
  readonly fadeS: number;
}

/** Suena un trozo de un sonido ya calculado o cargado, apagándolo al final. */
export function reproducirBuffer(
  buffer: AudioBuffer,
  { gain, startS, lastsS, fadeS }: BufferCut,
  rate = 1,
  retrasoS = 0,
): void {
  const ctx = contextoAudio();
  const inicio = ctx.currentTime + retrasoS;
  const dura = Math.min(lastsS, buffer.duration - startS);
  const fuente = ctx.createBufferSource();
  fuente.buffer = buffer;
  fuente.playbackRate.value = rate;
  const volumen = ctx.createGain();
  volumen.gain.setValueAtTime(gain, inicio);
  if (fadeS > 0) {
    volumen.gain.setValueAtTime(gain, inicio + Math.max(0, dura - fadeS));
    volumen.gain.linearRampToValueAtTime(0, inicio + dura);
  }
  fuente.connect(volumen).connect(salidaGeneral());
  registrar(fuente);
  fuente.start(inicio, startS, dura);
}

/**
 * Suena un balbuceo a partir de su plan (`planBabble`). Devuelve la duración del plan en segundos.
 * La voz pasa por un filtro de paso banda (el timbre); el eco y el metal se añaden encima.
 */
export function reproducirBalbuceo(
  voz: VoiceProposal,
  plan: readonly Syllable[],
  inicio?: number,
): number {
  const ctx = contextoAudio();
  const t0 = inicio ?? ctx.currentTime + 0.05;
  const timbre = ctx.createBiquadFilter();
  timbre.type = 'bandpass';
  timbre.frequency.value = voz.filtro;
  timbre.Q.value = 1.2;
  timbre.connect(salidaGeneral());

  if (voz.efecto === 'eco') {
    // Eco con realimentación: el sonido vuelve dos veces, cada vez más bajo. `intensidad` (0 a 1)
    // baja la parte mojada y la cola del eco; la voz seca sale igual, sin más volumen ni menos.
    const intensidad = Math.min(1, Math.max(0, voz.eco ?? 1));
    const retardo = ctx.createDelay(1);
    retardo.delayTime.value = 0.18;
    const realimentacion = ctx.createGain();
    realimentacion.gain.value = 0.35 * intensidad;
    const mojado = ctx.createGain();
    mojado.gain.value = intensidad;
    timbre.connect(retardo);
    retardo.connect(realimentacion);
    realimentacion.connect(retardo);
    retardo.connect(mojado).connect(salidaGeneral());
  }

  let duracion = 0;
  for (const silaba of plan) {
    const inicioSilaba = t0 + silaba.startS;
    const fin = inicioSilaba + silaba.durS;
    duracion = Math.max(duracion, silaba.startS + silaba.durS);

    const oscilador = ctx.createOscillator();
    oscilador.type = voz.onda;
    oscilador.frequency.setValueAtTime(silaba.freqHz, inicioSilaba);
    oscilador.frequency.exponentialRampToValueAtTime(silaba.endHz, fin);

    const envolvente = ctx.createGain();
    envolvente.gain.setValueAtTime(0, inicioSilaba);
    envolvente.gain.linearRampToValueAtTime(silaba.volume, inicioSilaba + 0.01);
    envolvente.gain.setValueAtTime(silaba.volume, inicioSilaba + silaba.durS * 0.7);
    envolvente.gain.linearRampToValueAtTime(0, fin);
    oscilador.connect(envolvente).connect(timbre);
    oscilador.start(inicioSilaba);
    oscilador.stop(fin + 0.02);
    registrar(oscilador);

    if (voz.efecto === 'metalico') {
      // Modulador no armónico (2,76 veces el tono): da el tono de cacharro de metal.
      const modulador = ctx.createOscillator();
      modulador.type = 'sine';
      modulador.frequency.value = silaba.freqHz * 2.76;
      const peso = ctx.createGain();
      peso.gain.value = 0.35;
      modulador.connect(peso).connect(envolvente);
      modulador.start(inicioSilaba);
      modulador.stop(fin + 0.02);
      registrar(modulador);
    }
  }
  return duracion;
}

/**
 * Suena un balbuceo con la garganta simulada. Devuelve su duración en segundos. No se guarda como
 * los efectos: cada frase es distinta.
 */
export function reproducirGarganta(
  voz: VoiceProposal,
  plan: readonly Syllable[],
  estado: Mood,
  semilla: string,
): number {
  const ctx = contextoAudio();
  const muestras = renderLayers(throatBabble(voz, plan, estado, createRng(semilla)), SAMPLE_RATE);
  const buffer = ctx.createBuffer(1, muestras.length, SAMPLE_RATE);
  buffer.copyToChannel(muestras, 0);
  const fuente = ctx.createBufferSource();
  fuente.buffer = buffer;
  fuente.connect(salidaGeneral());
  registrar(fuente);
  fuente.start();
  return buffer.duration;
}
