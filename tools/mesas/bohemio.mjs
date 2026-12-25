/** La tela tendida del bohemio. Las pinzas se borran del borde y se recolocan sueltas, sin deformarse. */
const PINZAS = [150, 325, 512, 732, 927, 1097];

export default {
  imagen: 'ref/fondos/mesa_bohemio.jpeg',
  franjas: [
    [0, 108],
    [1140, 1248],
  ],
  limpiar: PINZAS.map((x) => ({
    zona: [x - 20, 40, 40, 93],
    de: [x + (x > 1000 ? -62 : 38), 40],
    borde: 6,
  })),
  liso: [180, 162, 1070, 690],
  escala: 0.21,
  corte: [130, 160, 130, 140],
  repetir: ['abajo'],
  piezas: [318, 440, 566, 690, 814, 938].map((x, i) => ({
    de: [PINZAS[i] - 16, 45, 32, 90],
    en: [x, 126],
    escala: 0.3,
  })),
};
