/**
 * Como `historia_pansin_libro`, pero mirando a la pantalla: es la misma cara que `pansin_historia`, así que se le
 * ponen aquellos ojos. Hay que generar antes ese. Se genera en assets/sprites.
 */
import leyendo from './historia_pansin_libro.mjs';

const sprite = 'assets/sprites/pansin_historia.webp';

export default {
  ...leyendo,
  parches: [
    { sprite, zona: [105, 105, 23, 17], en: [131, 123] },
    { sprite, zona: [152, 105, 37, 23], en: [183, 123] },
  ],
};
