import type { ClientTypeId } from '../../../core/clients';
import type { ClientArt } from '../clientArt';
import { abuela } from './abuela';
import { bailarina } from './bailarina';
import { enanos } from './enanos';
import { gallina } from './gallina';
import { hamster } from './hamster';
import { luchador } from './luchador';
import { monja } from './monja';
import { rana } from './rana';
import { vater } from './vater';

/** La ficha de dibujo de cada cliente del core: si falta una, no compila. */
export const CLIENT_ART: Readonly<Record<ClientTypeId, ClientArt>> = {
  abuela,
  monja,
  luchador,
  bailarina,
  gallina,
  hamster,
  rana,
  vater,
  enanos,
};
