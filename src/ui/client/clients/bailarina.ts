import type { ClientArt } from '../clientArt';

/** Posiciones medidas sobre los sprites bailarina_*.png. El humo sale de los lados de la cabeza. */
export const bailarina: ClientArt = {
  sprites: {
    calm: 'bailarina_tranquilo',
    upset: 'bailarina_alterado',
    angry: 'bailarina_enfadado',
    happy: 'bailarina_contento',
  },
  sweat: { x: 76, y: 26 },
  smoke: [
    { x: 52, y: 34, direction: -1 },
    { x: 84, y: 37, direction: 1 },
  ],
};
