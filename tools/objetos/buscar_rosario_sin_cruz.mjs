/** El rosario de imitación: le falta la cruz. */
import { rosarioSinCruz } from './_buscar.mjs';

export default {
  imagen: await rosarioSinCruz(),
  /** Ancho del archivo en píxeles de juego. */
  ancho: 108,
  huecos: true,
};
