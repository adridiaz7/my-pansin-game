/** La dentadura de la abuela, con su diente de oro. */
import { dentaduraConOro } from './_buscar.mjs';

export default {
  imagen: await dentaduraConOro(),
  /** Ancho del archivo en píxeles de juego: el del bocadillo; en el montón se ve a dos tercios. */
  ancho: 120,
  ajustes: { grosor: 2.4 },
};
