/**
 * Fichas de los clientes normales (GDD §5.4). Son skins: el mismo código para todos, sin reglas
 * propias. El aspecto y la voz los pone la presentación a partir del `id`.
 */
import { CLIENT_PATIENCE_MS } from '../config';

export const CLIENT_TYPE_IDS = [
  'abuela',
  'monja',
  'luchador',
  'bailarina',
  'gallina',
  'hamster',
  'rana',
  'vater',
] as const;
/** Los que no salen en el sorteo: solo vienen cuando se les invita (`shop.invite`). */
export type GuestId = 'enanos';
export type ClientTypeId = (typeof CLIENT_TYPE_IDS)[number] | GuestId;

export interface ClientType {
  readonly id: ClientTypeId;
  /** Lo que tarda en agotarse su paciencia. */
  readonly patienceMs: number;
}

const client = (id: ClientTypeId): ClientType => ({ id, patienceMs: CLIENT_PATIENCE_MS[id] });

/** Escrita a mano, y no generada de la lista: así, si falta un cliente, no compila. */
export const CLIENT_TYPES: Readonly<Record<ClientTypeId, ClientType>> = {
  abuela: client('abuela'),
  monja: client('monja'),
  luchador: client('luchador'),
  bailarina: client('bailarina'),
  gallina: client('gallina'),
  hamster: client('hamster'),
  rana: client('rana'),
  vater: client('vater'),
  enanos: client('enanos'),
};
