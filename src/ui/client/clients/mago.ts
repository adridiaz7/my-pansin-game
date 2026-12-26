import type { ClientArt } from '../clientArt';

/** Posiciones medidas sobre los sprites mago_*.png. El humo sale de la base de las orejas de conejo. */
export const mago: ClientArt = {
  sprites: {
    calm: 'mago_tranquilo',
    upset: 'mago_alterado',
    angry: 'mago_enfadado',
    happy: 'mago_contento',
  },
  sweat: { x: 82, y: 47 },
  smoke: [
    { x: 57, y: 37, direction: -1 },
    { x: 84, y: 37, direction: 1 },
  ],
};
