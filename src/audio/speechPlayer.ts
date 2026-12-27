/** Las frases en el navegador: se calculan en otro hilo y suenan cuando se piden. */
import { AUDIO, DEFAULT_SETTINGS } from '../config';
import type { LayeredSound } from './layers';
import type { RenderRequest, RenderResponse } from './renderWorker';
import { salidaGeneral } from './reproduccion';
import { contextoAudio, SAMPLE_RATE } from './zzfxRender';

export interface SpeechPlayer {
  prepare(key: string, sound: LayeredSound): void;
  /** Si aún se está calculando, suena en cuanto esté, salvo que antes se calle. */
  say(key: string, onStart?: () => void): void;
  hush(): void;
  /** Más bajito mientras se juega. */
  focus(on: boolean): void;
}

/** `onDone`: ha terminado de hablar por su cuenta. */
export function createSpeechPlayer(onDone: () => void): SpeechPlayer {
  const ready = new Map<string, AudioBuffer>();
  const pending = new Map<number, string>();
  let worker: Worker | undefined;
  let nextId = 0;
  let wanted: { key: string; onStart: (() => void) | undefined } | undefined;
  let source: AudioBufferSourceNode | undefined;
  let output: GainNode | undefined;
  let playing = false;
  const level = () =>
    (DEFAULT_SETTINGS.voiceVolume / DEFAULT_SETTINGS.sfxVolume) *
    (playing ? AUDIO.mix.voiceWhilePlaying : 1);

  function hush(): void {
    wanted = undefined;
    source?.stop();
    source = undefined;
  }

  function start(buffer: AudioBuffer, onStart?: () => void): void {
    const ctx = contextoAudio();
    if (!output) {
      // La salida general ya lleva el volumen de los efectos: aquí se cambia por el de las voces.
      output = ctx.createGain();
      output.gain.value = level();
      output.connect(salidaGeneral());
    }
    const now = ctx.createBufferSource();
    now.buffer = buffer;
    now.connect(output);
    now.onended = () => {
      // Si lo ha cortado otro que habla, aún no se ha acabado.
      if (source !== now) return;
      source = undefined;
      onDone();
    };
    now.start();
    source = now;
    // Una sola vez.
    wanted = undefined;
    onStart?.();
  }

  function received({ data }: MessageEvent<RenderResponse>): void {
    const key = pending.get(data.id);
    pending.delete(data.id);
    if (key === undefined) return;
    const buffer = contextoAudio().createBuffer(1, data.samples.length, SAMPLE_RATE);
    buffer.copyToChannel(data.samples, 0);
    ready.set(key, buffer);
    if (wanted?.key === key) start(buffer, wanted.onStart);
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
    say(key, onStart) {
      hush();
      wanted = { key, onStart };
      const buffer = ready.get(key);
      if (buffer) start(buffer, onStart);
    },
    hush,
    focus(on) {
      playing = on;
      // Poco a poco: de golpe, a media frase, se nota.
      output?.gain.setTargetAtTime(level(), contextoAudio().currentTime, 0.08);
    },
  };
}
