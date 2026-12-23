import type { ClientArt } from '../clientArt';

/** Los tres enanos disfrazados. Dibujo PROVISIONAL, hecho con formas, hasta tener la imagen del autor. */
export const enanos: ClientArt = {
  sprites: { calm: 'enanos_tranquilo', upset: 'enanos_alterado', angry: 'enanos_enfadado' },
  sweat: { x: 78, y: 24 },
  smoke: [
    { x: 49, y: 28, direction: -1 },
    { x: 83, y: 28, direction: 1 },
  ],
};
