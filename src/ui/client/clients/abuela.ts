import type { ClientArt } from '../clientArt';

/** Posiciones medidas sobre los sprites abuela_*.png (132×108 en el juego). Vista de tres cuartos. */
export const abuela: ClientArt = {
  sprites: {
    calm: 'abuela_tranquilo',
    upset: 'abuela_alterado',
    angry: 'abuela_enfadado',
    happy: 'abuela_contento',
  },
  sweat: { x: 90, y: 31 },
  smoke: [
    { x: 36, y: 60, direction: -1 },
    { x: 87, y: 59, direction: 1 },
  ],
};
