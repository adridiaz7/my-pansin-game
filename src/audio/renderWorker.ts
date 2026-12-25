/**
 * Calcula un sonido en otro hilo. La garganta simulada tarda unas décimas de segundo, y en el hilo
 * del juego sería un tirón.
 */
import { renderLayers, type LayeredSound } from './layers';

export interface RenderRequest {
  readonly id: number;
  readonly sound: LayeredSound;
  readonly sampleRate: number;
}
export interface RenderResponse {
  readonly id: number;
  readonly samples: Float32Array<ArrayBuffer>;
}

self.onmessage = ({ data }: MessageEvent<RenderRequest>) => {
  const samples = renderLayers(data.sound, data.sampleRate);
  const response: RenderResponse = { id: data.id, samples };
  self.postMessage(response, { transfer: [samples.buffer] });
};
