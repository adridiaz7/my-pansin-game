/** Las frases en el navegador: se calculan en otro hilo y suenan cuando se piden. */
import { DEFAULT_SETTINGS } from '../config';
import type { LayeredSound } from './layers';
import type { RenderRequest, RenderResponse } from './renderWorker';
import { salidaGeneral } from './reproduccion';
import { contextoAudio, SAMPLE_RATE } from './zzfxRender';

export interface SpeechPlayer {
  prepare(key: string, sound: LayeredSound): void;
  /** Si aún se está calculando, suena en cuanto esté, salvo que antes se calle. */
  say(key: string): void;
  hush(): void;
}

export function createSpeechPlayer(): SpeechPlayer {
  const ready = new Map<string, AudioBuffer>();
  const pending = new Map<number, string>();
  let worker: Worker | undefined;
  let nextId = 0;
  let wanted: string | undefined;
  let source: AudioBufferSourceNode | undefined;
  let output: GainNode | undefined;

  function hush(): void {
    wanted = undefined;
    source?.stop();
    source = undefined;
  }

  function start(buffer: AudioBuffer): void {
    const ctx = contextoAudio();
    if (!output) {
      // La salida general ya lleva el volumen de los efectos: aquí se cambia por el de las voces.
      output = ctx.createGain();
      output.gain.value = DEFAULT_SETTINGS.voiceVolume / DEFAULT_SETTINGS.sfxVolume;
      output.connect(salidaGeneral());
    }
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(output);
    source.start();
  }

  function received({ data }: MessageEvent<RenderResponse>): void {
    const key = pending.get(data.id);
    pending.delete(data.id);
    if (key === undefined) return;
    const buffer = contextoAudio().createBuffer(1, data.samples.length, SAMPLE_RATE);
    buffer.copyToChannel(data.samples, 0);
    ready.set(key, buffer);
    if (wanted === key) start(buffer);
  }

  return {
    prepare(key, sound) {
      if (ready.has(key) || [...pending.values()].includes(key)) return;
      if (!worker) {
        worker = new Worker(new URL('./renderWorker.ts', import.meta.url), { type: 'module' });
        worker.onmessage = received;
      }
      const request: RenderRequest = { id: nextId++, sound, sampleRate: SAMPLE_RATE };
      pending.set(request.id, key);
      worker.postMessage(request);
    },
    say(key) {
      hush();
      wanted = key;
      const buffer = ready.get(key);
      if (buffer) start(buffer);
    },
    hush,
  };
}
