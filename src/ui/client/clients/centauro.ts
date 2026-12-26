import type { ClientArt } from '../clientArt';

/** Posiciones medidas sobre los sprites centauro_*.png. Bufa por el morro y echa humo por una oreja. */
export const centauro: ClientArt = {
  sprites: {
    calm: 'centauro_tranquilo',
    upset: 'centauro_alterado',
    angry: 'centauro_enfadado',
    happy: 'centauro_contento',
  },
  sweat: { x: 78, y: 30 },
  smoke: [
    { x: 41, y: 56, direction: -1 },
    { x: 74, y: 13, direction: 1 },
  ],
};
