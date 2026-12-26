import type { ClientArt } from '../clientArt';

/** Posiciones medidas sobre los sprites gallina_*.png. El humo sale de los lados de la cara. */
export const gallina: ClientArt = {
  sprites: {
    calm: 'gallina_tranquilo',
    upset: 'gallina_alterado',
    angry: 'gallina_enfadado',
    happy: 'gallina_contento',
  },
  sweat: { x: 74, y: 32 },
  smoke: [
    { x: 48, y: 42, direction: -1 },
    { x: 84, y: 44, direction: 1 },
  ],
};
