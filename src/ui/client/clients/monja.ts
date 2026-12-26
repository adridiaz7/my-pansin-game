import type { ClientArt } from '../clientArt';

/** Posiciones medidas sobre los sprites monja_*.png. Las orejas van bajo la toca: el humo sale de ella. */
export const monja: ClientArt = {
  sprites: {
    calm: 'monja_tranquilo',
    upset: 'monja_alterado',
    angry: 'monja_enfadado',
    happy: 'monja_contento',
  },
  sweat: { x: 83, y: 27 },
  smoke: [
    { x: 52, y: 42, direction: -1 },
    { x: 87, y: 42, direction: 1 },
  ],
};
