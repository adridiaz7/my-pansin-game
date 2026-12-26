/** Imitación casi igual: las mismas gafas sin cadenita. */
import { gafasSinCadena } from './_buscar.mjs';

export default {
  imagen: await gafasSinCadena(),
  /** Ancho del archivo en píxeles de juego: el del bocadillo; en el montón se ve a dos tercios. */
  ancho: 129,
  ajustes: { grosor: 2.4 },
};
