import type { ClientTypeId } from '../../../core/clients';
import type { ClientArt } from '../clientArt';
import { abuela } from './abuela';
import { luchador } from './luchador';
import { monja } from './monja';

/** La ficha de dibujo de cada cliente del core: si falta una, no compila. */
export const CLIENT_ART: Readonly<Record<ClientTypeId, ClientArt>> = { abuela, monja, luchador };
