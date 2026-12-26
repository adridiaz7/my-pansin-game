import type { ClientArt } from '../clientArt';

/** Posiciones medidas sobre los sprites buzo_*.png. El humo sale de la rejilla del casco, y el que suda es el casco. */
export const buzo: ClientArt = {
  sprites: {
    calm: 'buzo_tranquilo',
    upset: 'buzo_alterado',
    angry: 'buzo_enfadado',
    happy: 'buzo_contento',
  },
  sweat: { x: 82, y: 23 },
  smoke: [
    { x: 61, y: 12, direction: -1 },
    { x: 71, y: 12, direction: 1 },
  ],
};
