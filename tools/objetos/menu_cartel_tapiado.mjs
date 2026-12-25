/**
 * El cartel tapiado de Infinito.
 * Se genera con: node tools/comic.mjs --objeto=menu_cartel_tapiado assets/sprites
 */
export default {
  imagen: 'ref/objetos/menu_carteles.jpeg',
  /** Ancho en píxeles de juego: el cartel más el margen. */
  ancho: 224,
  /** El trozo de la lámina: x, y, ancho y alto, de 0 a 1. */
  recorte: [0, 0.5, 0.5, 0.48],
  ajustes: { saturacion: 1, contraste: 1.02 },
};
