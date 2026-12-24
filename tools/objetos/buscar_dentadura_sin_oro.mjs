/** Imitación casi igual: la dentadura sin diente de oro. */
import { dentaduraSinOro } from './_buscar.mjs';

export default {
  imagen: await dentaduraSinOro(),
  /** Ancho del archivo en píxeles de juego: el del bocadillo; en el montón se ve a dos tercios. */
  ancho: 120,
  ajustes: { grosor: 2.4 },
};
