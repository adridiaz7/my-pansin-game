import type { ClientArt } from '../clientArt';

/** Posiciones medidas sobre los sprites funcionaria_*.png. El humo sale de las orejas, entre el cardado. */
export const funcionaria: ClientArt = {
  sprites: {
    calm: 'funcionaria_tranquilo',
    upset: 'funcionaria_alterado',
    angry: 'funcionaria_enfadado',
    happy: 'funcionaria_contento',
  },
  sweat: { x: 76, y: 35 },
  smoke: [
    { x: 48, y: 52, direction: -1 },
    { x: 83, y: 52, direction: 1 },
  ],
};
