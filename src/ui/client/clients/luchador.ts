import type { ClientArt } from '../clientArt';

/** Posiciones medidas sobre los sprites luchador_*.png. El humo sale de los lados de la máscara. */
export const luchador: ClientArt = {
  sprites: {
    calm: 'luchador_tranquilo',
    upset: 'luchador_alterado',
    angry: 'luchador_enfadado',
    happy: 'luchador_contento',
  },
  sweat: { x: 84, y: 22 },
  smoke: [
    { x: 46, y: 40, direction: -1 },
    { x: 88, y: 42, direction: 1 },
  ],
};
