import type { ClientArt } from '../clientArt';

/** Posiciones medidas sobre los sprites alien_*.png. Un humo sale de la antena y el otro, de debajo de la peluca. */
export const alien: ClientArt = {
  sprites: {
    calm: 'alien_tranquilo',
    upset: 'alien_alterado',
    angry: 'alien_enfadado',
    happy: 'alien_contento',
  },
  sweat: { x: 74, y: 26 },
  smoke: [
    { x: 39, y: 44, direction: -1 },
    { x: 86, y: 11, direction: 1 },
  ],
};
