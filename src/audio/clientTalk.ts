/** Lo que dice cada cliente en la tienda. No se lee en ningún sitio: solo se le oye, con su voz. */
import type { ClientTypeId } from '../core/clients';
import type { ProductId } from '../core/recipes';
import { es } from '../i18n/es';
import type { Line } from './talk';

export interface Speaker {
  readonly id: number;
  readonly type: ClientTypeId;
  readonly product: ProductId;
}

export interface ClientLines {
  /** Al llegar al mostrador. */
  readonly order: Line;
  /** Cuando se le acaba la paciencia. */
  readonly hurry: Line;
  readonly thanks: Line;
  readonly leaving: Line;
}

const { orders, hurry, thanks, leaving } = es.clients;

/** Por turnos según su número: dos seguidos no dicen lo mismo. */
export function clientLines({ id, type, product }: Speaker): ClientLines {
  // El esbirro aún no tiene voz propia.
  const who = type === 'esbirro' ? 'alien' : type;
  const turn = (lines: readonly string[]) => lines[id % lines.length]!;
  return {
    order: { who, text: orders[product], mood: 'tranquilo' },
    hurry: { who, text: turn(hurry), mood: 'enfadado' },
    thanks: { who, text: turn(thanks), mood: 'alterado' },
    leaving: { who, text: turn(leaving), mood: 'enfadado' },
  };
}
