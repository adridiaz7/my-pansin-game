/**
 * Fichas de los clientes normales (GDD §5.4). Son skins: el mismo código para todos, sin reglas
 * propias. El aspecto y la voz los pone la presentación a partir del `id`.
 */
import { CLIENT_PATIENCE_MS, UNLOCK_DAY } from '../config';
import { unlockedOn } from './unlocks';

export const CLIENT_TYPE_IDS = [
  'abuela',
  'monja',
  'luchador',
  'bailarina',
  'gallina',
  'hamster',
  'rana',
  'vater',
  'funcionaria',
  'abueloRadio',
  'opera',
  'caballero',
  'momia',
  'mago',
  'buzo',
  'medioSenor',
  'alien',
  'dibujo',
  'centauro',
] as const;
/** Los que no salen en el sorteo: solo vienen cuando se les invita (`shop.invite`). */
export type GuestId = 'enanos' | 'esbirro';
export type ClientTypeId = (typeof CLIENT_TYPE_IDS)[number] | GuestId;
/** Los que tienen dibujos y voz propios: el esbirro, de momento, es un monigote que habla con voz prestada. */
export type DrawnClientId = Exclude<ClientTypeId, 'esbirro'>;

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
  funcionaria: client('funcionaria'),
  abueloRadio: client('abueloRadio'),
  opera: client('opera'),
  caballero: client('caballero'),
  momia: client('momia'),
  mago: client('mago'),
  buzo: client('buzo'),
  medioSenor: client('medioSenor'),
  alien: client('alien'),
  dibujo: client('dibujo'),
  centauro: client('centauro'),
  enanos: client('enanos'),
  esbirro: client('esbirro'),
};

/** Los que entran en el sorteo ese día (GDD §8.3). Los invitados no: vienen solo si se les llama. */
export const clientsOn = (day: number): DrawnClientId[] =>
  unlockedOn(day, CLIENT_TYPE_IDS, UNLOCK_DAY.clients);

/** Los que se estrenan ese día. El primero no cuenta: allí todos son nuevos. */
export const debutsOn = (day: number): ClientTypeId[] =>
  day === 1 ? [] : CLIENT_TYPE_IDS.filter((id) => UNLOCK_DAY.clients[id] === day);
