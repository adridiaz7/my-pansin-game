/** La sábana entre nubes del dormilón, sin las dos nubes pequeñas, que se metían donde se juega. */
export default {
  imagen: 'ref/fondos/mesa_dormilon.jpeg',
  // Cada una se tapa con un tramo del marco sin nubes.
  limpiar: [
    { zona: [174, 222, 82, 95], de: [174, 372], borde: 4 },
    { zona: [1000, 530, 76, 80], de: [1000, 390], borde: 4 },
  ],
  liso: [192, 170, 1056, 666],
  escala: 0.23,
  corte: [200, 170, 200, 170],
};
