/** Imitación: colmillos de vampiro. */
import { colmillos } from './_buscar.mjs';

export default {
  imagen: await colmillos(),
  /** Ancho del archivo en píxeles de juego: el del bocadillo; en el montón se ve a dos tercios. */
  ancho: 120,
  ajustes: { grosor: 2.4 },
};
