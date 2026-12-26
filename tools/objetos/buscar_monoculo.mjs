/** Imitación: monóculo. */
import { CAJAS, GAFAS, recortar } from './_buscar.mjs';

export default {
  imagen: await recortar(GAFAS, CAJAS.monoculo),
  /** Ancho del archivo en píxeles de juego: el del bocadillo; en el montón se ve a dos tercios. */
  ancho: 96,
  ajustes: { grosor: 2.4 },
};
