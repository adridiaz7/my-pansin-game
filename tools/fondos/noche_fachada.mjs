/**
 * La calle y la panadería de noche, para «Anoche» y el menú. El dibujo es de 16:9, justo la zona segura
 * de 960×540: se alarga reflejando las orillas hasta 1200×540, más 24 px por cada lado para las
 * sacudidas. Los huecos de sus ventanas están medidos en `src/ui/story/anocheLayout.ts`.
 * Se genera con: node tools/comic.mjs --fondo=noche_fachada
 */
export default {
  imagen: 'ref/fondos/noche_fachada.jpeg',
  tonos: 44,
  ancho: 1248,
  alto: 588,
  desde: 0,
  // En píxeles del original (1344×756): 144 y 24 de juego. A la izquierda no se llega a la luna.
  borde: { lados: 202, vertical: 34, bandas: [140, 90] },
  // Es de noche: sin aclararlo como a los demás fondos.
  ajustes: { contraste: 1, brillo: 104, papel: 0.12 },
};
