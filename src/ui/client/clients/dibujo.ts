import type { ClientArt } from '../clientArt';

/** Posiciones medidas sobre los sprites dibujo_*.png. No le han pintado orejas: el humo sale de los lados de la cabeza. */
export const dibujo: ClientArt = {
  sprites: {
    calm: 'dibujo_tranquilo',
    upset: 'dibujo_alterado',
    angry: 'dibujo_enfadado',
    happy: 'dibujo_contento',
  },
  sweat: { x: 86, y: 38 },
  smoke: [
    { x: 36, y: 50, direction: -1 },
    { x: 96, y: 50, direction: 1 },
  ],
};
