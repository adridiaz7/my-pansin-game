/**
 * El tablón de SHITTY, roto y con su clavo arriba a la izquierda.
 * Se genera con: node tools/comic.mjs --objeto=menu_tablon_shitty assets/sprites
 */
export default {
  imagen: 'ref/objetos/menu_tablones.jpeg',
  /** Ancho en píxeles de juego: el tablón más el margen del contorno. */
  ancho: 378,
  /** El trozo de la lámina: x, y, ancho y alto, de 0 a 1. */
  recorte: [0, 0.34, 1, 0.31],
  ajustes: { saturacion: 1, contraste: 1.02 },
};
