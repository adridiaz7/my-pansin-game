/** Las grabaciones y las recetas por capas en el navegador: se preparan antes y suenan al momento. */
import type { HeldSound } from './gameAudio';
import type { SoundRole } from './mix';
import type { LayeredSound } from './layers';
import { clipIdOf, clipWindow, type Clip, type RecordedSound } from './recorded';
import type { RenderRequest, RenderResponse } from './renderWorker';
import { mantenerBuffer, reproducirBuffer, volumenDe, type BufferCut } from './reproduccion';
import { contextoAudio, SAMPLE_RATE } from './zzfxRender';

/** Solo las direcciones: cada archivo se pide al preparar la escena que lo usa. */
const FILES = import.meta.glob<string>('../../assets/audio/sfx/*.{mp3,wav,ogg,flac,m4a}', {
  eager: true,
  query: '?url',
  import: 'default',
});
/** Por su número de Freesound. */
const URLS = new Map(Object.entries(FILES).map(([path, url]) => [clipIdOf(path), url]));

export interface RecordedPlayer {
  load(name: string, sound: RecordedSound): void;
  /** `false` si no está listo: falta el archivo o aún se prepara. */
  play(name: string, rate: number, delayS: number, role: SoundRole): boolean;
  /** `undefined` si no está listo. */
  hold(name: string): HeldSound | undefined;
}

export function createRecordedPlayer(): RecordedPlayer {
  const ready = new Map<string, { buffer: AudioBuffer; cut: BufferCut }>();
  const asked = new Set<string>();
  const rendering = new Map<number, string>();
  let worker: Worker | undefined;
  let nextId = 0;

  async function fetchClip(name: string, clip: Clip): Promise<void> {
    const url = URLS.get(clip.id);
    if (!url) return;
    const response = await fetch(url);
    const buffer = await contextoAudio().decodeAudioData(await response.arrayBuffer());
    const { volume, fromS, lastsS = Infinity, fadeS = 0 } = clip;
    const window = clipWindow(buffer.getChannelData(0), buffer.sampleRate, volume, lastsS, fromS);
    ready.set(name, { buffer, cut: { ...window, lastsS, fadeS } });
  }

  /** En otro hilo: las voces tardan unas décimas y aquí darían un tirón. */
  function render(name: string, sound: LayeredSound): void {
    if (!worker) {
      worker = new Worker(new URL('./renderWorker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }: MessageEvent<RenderResponse>) => {
        const buffer = contextoAudio().createBuffer(1, data.samples.length, SAMPLE_RATE);
        buffer.copyToChannel(data.samples, 0);
        const cut = { gain: 1, startS: 0, lastsS: Infinity, fadeS: 0 };
        ready.set(rendering.get(data.id)!, { buffer, cut });
      };
    }
    const request: RenderRequest = { id: nextId++, sound, sampleRate: SAMPLE_RATE };
    rendering.set(request.id, name);
    worker.postMessage(request);
  }

  return {
    load(name, sound) {
      if (asked.has(name)) return;
      asked.add(name);
      if (sound.kind === 'layered') render(name, sound.sound);
      else {
        fetchClip(name, sound).catch((error: unknown) => {
          console.warn(`No se ha podido cargar el sonido «${name}»: ${String(error)}`);
        });
      }
    },
    play(name, rate, delayS, role) {
      const found = ready.get(name);
      if (found) {
        const { buffer, cut } = found;
        reproducirBuffer(buffer, { ...cut, gain: volumenDe(buffer, role, cut.gain) }, rate, delayS);
      }
      return found !== undefined;
    },
    hold(name) {
      const found = ready.get(name);
      return (
        found && mantenerBuffer(found.buffer, volumenDe(found.buffer, 'action', found.cut.gain))
      );
    },
  };
}
