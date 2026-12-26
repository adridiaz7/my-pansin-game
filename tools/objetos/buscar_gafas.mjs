/** Las gafas de la abuela: rojas y con su cadenita. */
import { gafasConCadena } from './_buscar.mjs';

export default {
  imagen: await gafasConCadena(),
  /** Ancho del archivo en píxeles de juego: el del bocadillo; en el montón se ve a dos tercios. */
  ancho: 129,
  huecos: true,
  ajustes: { grosor: 2.4 },
};
