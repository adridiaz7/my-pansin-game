import type { ClientArt } from '../clientArt';

/** Posiciones medidas sobre los sprites caballero_*.png. El humo se escapa por debajo del colador. */
export const caballero: ClientArt = {
  sprites: {
    calm: 'caballero_tranquilo',
    upset: 'caballero_alterado',
    angry: 'caballero_enfadado',
    happy: 'caballero_contento',
  },
  sweat: { x: 74, y: 32 },
  smoke: [
    { x: 51, y: 39, direction: -1 },
    { x: 82, y: 43, direction: 1 },
  ],
};
