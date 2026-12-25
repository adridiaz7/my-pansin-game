/**
 * El tablón de BAKERY, con dos flejes.
 * Se genera con: node tools/comic.mjs --objeto=menu_tablon_bakery assets/sprites
 */
export default {
  imagen: 'ref/objetos/menu_tablones.jpeg',
  /** Ancho en píxeles de juego: el tablón más el margen del contorno. */
  ancho: 458,
  /** El trozo de la lámina: x, y, ancho y alto, de 0 a 1. */
  recorte: [0, 0.66, 1, 0.32],
  ajustes: { saturacion: 1, contraste: 1.02 },
};
