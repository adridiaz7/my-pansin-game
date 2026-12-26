/** Los dos huevos fritos con los que se apaña sin gafas. */
import { CAJAS, GAFAS, recortar } from './_buscar.mjs';

export default {
  imagen: await recortar(GAFAS, CAJAS.huevos),
  /** Ancho del archivo en píxeles de juego: el del bocadillo; en el montón se ve a dos tercios. */
  ancho: 144,
  ajustes: { grosor: 2.4 },
};
