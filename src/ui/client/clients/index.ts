import type { DrawnClientId } from '../../../core/clients';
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
import { abueloRadio } from './abueloRadio';
import { alien } from './alien';
import { buzo } from './buzo';
import { caballero } from './caballero';
import { centauro } from './centauro';
import { dibujo } from './dibujo';
import { funcionaria } from './funcionaria';
import { mago } from './mago';
import { medioSenor } from './medioSenor';
import { momia } from './momia';
import { opera } from './opera';

/** La ficha de dibujo de cada cliente del core: si falta una, no compila. */
export const CLIENT_ART: Readonly<Record<DrawnClientId, ClientArt>> = {
  abuela,
  monja,
  luchador,
  bailarina,
  gallina,
  hamster,
  rana,
  vater,
  funcionaria,
  abueloRadio,
  opera,
  caballero,
  momia,
  mago,
  buzo,
  medioSenor,
  alien,
  dibujo,
  centauro,
  enanos,
};
