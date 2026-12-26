import type { ClientArt } from '../clientArt';

/** Posiciones medidas sobre los sprites abuelo_radio_*.png. El humo sale de las dos orejas; el de la izquierda, por detrás del transistor. */
export const abueloRadio: ClientArt = {
  sprites: {
    calm: 'abuelo_radio_tranquilo',
    upset: 'abuelo_radio_alterado',
    angry: 'abuelo_radio_enfadado',
    happy: 'abuelo_radio_contento',
  },
  sweat: { x: 80, y: 31 },
  smoke: [
    { x: 44, y: 45, direction: -1 },
    { x: 89, y: 45, direction: 1 },
  ],
};
