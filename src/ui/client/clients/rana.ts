import type { ClientArt } from '../clientArt';

/** Posiciones medidas sobre los sprites rana_*.png. El humo sale de los lados de la cabeza. */
export const rana: ClientArt = {
  sprites: {
    calm: 'rana_tranquilo',
    upset: 'rana_alterado',
    angry: 'rana_enfadado',
    happy: 'rana_contento',
  },
  sweat: { x: 80, y: 34 },
  smoke: [
    { x: 46, y: 40, direction: -1 },
    { x: 90, y: 40, direction: 1 },
  ],
};
