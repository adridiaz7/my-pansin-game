/**
 * Fichas de los clientes normales (GDD §5.4). Son skins: el mismo código para todos, sin reglas
 * propias. El aspecto y la voz los pone la presentación a partir del `id`.
 */
import { CLIENT_PATIENCE_MS } from '../config';

export const CLIENT_TYPE_IDS = ['abuela', 'monja', 'luchador'] as const;
export type ClientTypeId = (typeof CLIENT_TYPE_IDS)[number];

export interface ClientType {
  readonly id: ClientTypeId;
  /** Lo que tarda en agotarse su paciencia. */
  readonly patienceMs: number;
}

export const CLIENT_TYPES: Readonly<Record<ClientTypeId, ClientType>> = {
  abuela: { id: 'abuela', patienceMs: CLIENT_PATIENCE_MS.abuela },
  monja: { id: 'monja', patienceMs: CLIENT_PATIENCE_MS.monja },
  luchador: { id: 'luchador', patienceMs: CLIENT_PATIENCE_MS.luchador },
};
