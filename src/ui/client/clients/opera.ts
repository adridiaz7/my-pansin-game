import type { ClientArt } from '../clientArt';

/** Posiciones medidas sobre los sprites opera_*.png. El humo sale de las orejas, bajo el moño. */
export const opera: ClientArt = {
  sprites: {
    calm: 'opera_tranquilo',
    upset: 'opera_alterado',
    angry: 'opera_enfadado',
    happy: 'opera_contento',
  },
  sweat: { x: 75, y: 32 },
  smoke: [
    { x: 47, y: 47, direction: -1 },
    { x: 83, y: 47, direction: 1 },
  ],
};
