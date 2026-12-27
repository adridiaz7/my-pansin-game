/**
 * El ritmo de la jornada (GDD §8.4): sigue al jugador. Sube con cada pedido perfecto y baja al fallar, así
 * que aprieta a quien lo domina sin hundir a quien está aprendiendo.
 */
import { TEMPO } from '../config';
import type { EventBus } from './events';
import type { ShopEvents } from './shop';

export interface Tempo {
  /** Multiplicador de velocidad de los microjuegos. */
  readonly speed: number;
  /** Si va lanzado: la cola se rellena antes. */
  readonly hot: boolean;
}

export interface TempoOptions {
  bus: EventBus<ShopEvents>;
  /** El del día al abrir, y su tope. */
  from: number;
  to: number;
}

export function createTempo({ bus, from, to }: TempoOptions): Tempo {
  /** Pedidos perfectos acumulados, hasta los que dan el tope. */
  let heat = 0;
  const cool = () => (heat = Math.floor(heat / 2));

  bus.on('customerServed', ({ failures }) => {
    if (failures === 0) heat = Math.min(TEMPO.fullAt, heat + 1);
  });
  bus.on('stepFailed', cool);
  // Si se va por agotar los reintentos, el paso fallado ya lo ha frenado.
  bus.on('customerLost', ({ reason, attended }) => {
    if (attended && reason === 'patience') cool();
  });

  return {
    get speed() {
      const { hotFrom, fullAt } = TEMPO;
      return from + (to - from) * Math.max(0, (heat - hotFrom + 1) / (fullAt - hotFrom + 1));
    },
    get hot() {
      return heat >= TEMPO.hotFrom;
    },
  };
}
