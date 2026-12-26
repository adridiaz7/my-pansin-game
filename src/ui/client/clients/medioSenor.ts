import type { ClientArt } from '../clientArt';

/** Posiciones medidas sobre los sprites medio_senor_*.png. El humo sale de las orejas, bajo el bombín. */
export const medioSenor: ClientArt = {
  sprites: {
    calm: 'medio_senor_tranquilo',
    upset: 'medio_senor_alterado',
    angry: 'medio_senor_enfadado',
    happy: 'medio_senor_contento',
  },
  sweat: { x: 76, y: 32 },
  smoke: [
    { x: 47, y: 46, direction: -1 },
    { x: 85, y: 46, direction: 1 },
  ],
};
