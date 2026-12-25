/**
 * El libro que Pansin lee en el baño, visto por fuera.
 * Se genera con: node tools/comic.mjs --objeto=anoche_libro assets/sprites
 */
export default {
  imagen: 'ref/objetos/noche_zapato_libro.jpeg',
  /** Ancho en píxeles de juego. */
  ancho: 184,
  /** El trozo de la lámina: x, y, ancho y alto, de 0 a 1. */
  recorte: [0.5, 0, 0.5, 1],
  ajustes: { saturacion: 1, contraste: 1.02 },
};
