import type { ClientArt } from '../clientArt';

/** Posiciones medidas sobre los sprites hamster_*.png. El humo sale de las orejas. */
export const hamster: ClientArt = {
  sprites: {
    calm: 'hamster_tranquilo',
    upset: 'hamster_alterado',
    angry: 'hamster_enfadado',
    happy: 'hamster_contento',
  },
  sweat: { x: 86, y: 42 },
  smoke: [
    { x: 45, y: 27, direction: -1 },
    { x: 95, y: 30, direction: 1 },
  ],
};
