import type { ClientArt } from '../clientArt';

/** Posiciones medidas sobre los sprites vater_*.png. El humo sale de la loza y de la cisterna. */
export const vater: ClientArt = {
  sprites: {
    calm: 'vater_tranquilo',
    upset: 'vater_alterado',
    angry: 'vater_enfadado',
    happy: 'vater_contento',
  },
  sweat: { x: 86, y: 56 },
  smoke: [
    { x: 46, y: 58, direction: -1 },
    { x: 110, y: 34, direction: 1 },
  ],
};
