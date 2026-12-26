/** Imitación: labios de cera. */
import { CAJAS, DIENTES, recortar } from './_buscar.mjs';

export default {
  imagen: await recortar(DIENTES, CAJAS.labios),
  /** Ancho del archivo en píxeles de juego: el del bocadillo; en el montón se ve a dos tercios. */
  ancho: 114,
  ajustes: { grosor: 2.4 },
};
