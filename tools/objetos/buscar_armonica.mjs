/** Imitación: armónica. */
import { CAJAS, DIENTES, recortar } from './_buscar.mjs';

export default {
  imagen: await recortar(DIENTES, CAJAS.armonica),
  /** Ancho del archivo en píxeles de juego: el del bocadillo; en el montón se ve a dos tercios. */
  ancho: 129,
  ajustes: { grosor: 2.4 },
};
