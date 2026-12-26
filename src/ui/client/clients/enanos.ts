import type { ClientArt } from '../clientArt';

/** Posiciones medidas sobre los sprites enanos_*.png. El humo y la gota son del de arriba, el del sombrero. */
export const enanos: ClientArt = {
  sprites: {
    calm: 'enanos_tranquilo',
    upset: 'enanos_alterado',
    angry: 'enanos_enfadado',
    happy: 'enanos_contento',
  },
  sweat: { x: 79, y: 28 },
  smoke: [
    { x: 51, y: 34, direction: -1 },
    { x: 82, y: 33, direction: 1 },
  ],
};
