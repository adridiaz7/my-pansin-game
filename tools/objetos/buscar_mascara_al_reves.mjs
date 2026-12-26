/** La máscara de imitación: los colores, cambiados. */
import { mascaraAlReves } from './_buscar.mjs';

export default {
  imagen: await mascaraAlReves(),
  /** Ancho del archivo en píxeles de juego. */
  ancho: 120,
  huecos: true,
};
