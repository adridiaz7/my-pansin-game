/** El mapa de la partida del gigante, sin dibujos en medio: la vela y la piedra, a las esquinas. */
export default {
  imagen: 'ref/fondos/mesa_gigante.jpeg',
  // Parte de la madera de los lados, para que el pergamino llegue casi al borde.
  franjas: [
    [100, 165],
    [1078, 1143],
  ],
  // Cada adorno se tapa con pergamino liso de al lado.
  limpiar: [
    { zona: [210, 140, 140, 185], de: [420, 140] },
    { zona: [330, 180, 145, 75], de: [500, 180] },
    { zona: [760, 140, 285, 250], de: [460, 140], borde: 24 },
    { zona: [208, 475, 270, 215], de: [530, 440], borde: 24 },
    { zona: [925, 595, 115, 100], de: [760, 580] },
  ],
  liso: [212, 146, 1036, 704],
  escala: 0.22,
  corte: [130, 110, 130, 110],
  piezas: [
    { de: [222, 150, 98, 108], en: [304, 118], escala: 0.34, ovalo: true },
    { de: [940, 603, 84, 78], en: [951, 535], escala: 0.32, ovalo: true },
  ],
};
