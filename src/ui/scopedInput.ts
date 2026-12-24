import type { InputEventName, InputEvents, InputSource } from '../core/input';
import { isInside, type Rect } from './coords';

/** La entrada que se le presta a un microjuego. */
export interface ScopedInput extends InputSource {
  /** Suscripciones sin cancelar: si queda alguna tras `destroy()`, el microjuego no ha limpiado. */
  readonly liveCount: number;
  /** Corta todas las suscripciones que sigan vivas. */
  close(): void;
}

/**
 * Filtra la entrada para un microjuego: las pulsaciones que empiezan fuera de su zona son de la tienda.
 * Las que empiezan dentro le pertenecen hasta que se sueltan, aunque el dedo se salga.
 */
export function createScopedInput(source: InputSource, area: Rect): ScopedInput {
  /** Punteros cuya pulsación empezó fuera. */
  const foreign = new Set<number>();
  /** La suelta que se está repartiendo, si es de una pulsación de fuera. */
  let foreignUp: unknown;
  const live = new Set<() => void>();

  // Se suscriben las primeras: todo está al día cuando se avisa al microjuego.
  const own = [
    source.on('pointerDown', (data) => {
      if (isInside(data, area)) foreign.delete(data.pointerId);
      else foreign.add(data.pointerId);
    }),
    source.on('pointerUp', (data) => {
      foreignUp = foreign.delete(data.pointerId) ? data : undefined;
    }),
  ];

  return {
    on<K extends InputEventName>(event: K, handler: (data: InputEvents[K]) => void) {
      const off = source.on(event, (data) => {
        if (data && 'pointerId' in data && (foreign.has(data.pointerId) || data === foreignUp))
          return;
        handler(data);
      });
      live.add(off);
      return () => {
        off();
        live.delete(off);
      };
    },
    get liveCount() {
      return live.size;
    },
    close() {
      for (const off of own) off();
      for (const off of live) off();
      live.clear();
    },
  };
}
