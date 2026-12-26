/** Despertador, uno de los trastos. */
import { relojConAgujas } from './_buscar.mjs';

export default {
  imagen: await relojConAgujas(),
  /** Ancho del archivo en píxeles de juego. */
  ancho: 62,
  huecos: true,
};
