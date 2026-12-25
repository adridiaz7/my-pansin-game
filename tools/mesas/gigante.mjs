/** El mapa de la partida del gigante, con su cuadrícula: la vela y las piedras, a las esquinas. */
export default {
  imagen: 'ref/fondos/mesa_gigante.jpeg',
  // Dos columnas enteras de la cuadrícula menos: así las casillas siguen casi cuadradas en la zona de juego.
  franjas: [
    [573, 625],
    [729, 781],
  ],
  // Cada adorno se tapa con el mapa de cuatro casillas más allá.
  limpiar: [
    { zona: [1008, 160, 80, 30], de: [798, 160], borde: 6 },
    { zona: [1008, 184, 80, 66], de: [1008, 394], borde: 6 },
    { zona: [170, 598, 70, 54], de: [170, 388] },
  ],
  // Lo liso es la cuadrícula, y los cortes acaban donde empieza: así se estira toda por igual.
  liso: [207, 208, 1040, 626],
  escala: 0.3,
  corte: [108, 91, 108, 91],
  piezas: [
    { de: [1018, 168, 66, 76], en: [304, 118], escala: 0.34, ovalo: true },
    { de: [174, 602, 62, 46], en: [951, 535], escala: 0.4, ovalo: true },
  ],
};
