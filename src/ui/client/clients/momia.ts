import type { ClientArt } from '../clientArt';

/** Posiciones medidas sobre los sprites momia_*.png. No se le ven las orejas: el humo sale de la cabeza, entre las vendas. */
export const momia: ClientArt = {
  sprites: {
    calm: 'momia_tranquilo',
    upset: 'momia_alterado',
    angry: 'momia_enfadado',
    happy: 'momia_contento',
  },
  sweat: { x: 80, y: 30 },
  smoke: [
    { x: 44, y: 28, direction: -1 },
    { x: 88, y: 28, direction: 1 },
  ],
};
