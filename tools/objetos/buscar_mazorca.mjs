/** La mazorca con la que se apaña sin dentadura. */
import { mazorcaTumbada } from './_buscar.mjs';

export default {
  imagen: await mazorcaTumbada(),
  /** Ancho del archivo en píxeles de juego: el del bocadillo; en el montón se ve a dos tercios. */
  ancho: 138,
  ajustes: { grosor: 2.4 },
};
