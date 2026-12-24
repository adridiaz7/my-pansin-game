import { bocaGritando, parpado, sofoco, trazo } from '../comic-caras.mjs';

const PARPADO = '#8fa03c';

const parpados = (caida, color = PARPADO) =>
  parpado({
    id: 'izq',
    ojo: [287, 299, 31, 30],
    desde: [256, 283 + caida],
    hasta: [318, 297 + caida],
    color,
  }) +
  parpado({
    id: 'medio',
    ojo: [360, 274, 35, 33],
    desde: [325, 262 + caida],
    hasta: [395, 262 + caida],
    color,
  }) +
  parpado({
    id: 'der',
    ojo: [445, 301, 36, 32],
    desde: [409, 299 + caida],
    hasta: [481, 283 + caida],
    color,
  });

const OJOS = [
  [287, 299, 29, 28],
  [360, 274, 33, 31],
  [445, 301, 34, 30],
];

/** Toda la cara, sin llegar al pelo ni al collar. */
const CARA =
  'M262,215 Q300,150 380,130 Q470,140 505,230 Q515,330 500,410 Q470,500 360,512 Q250,500 225,410 Q215,300 262,215 Z';

export default {
  imagen: 'ref/personajes/alien.jpeg',
  tonos: 14,
  // Tres ojos, tres cejas: la del medio baja recta y las otras dos se inclinan.
  cejas: {
    trazos: [
      {
        puntos: [
          [257, 253],
          [275, 238],
          [295, 228],
          [312, 224],
        ],
        radio: 11,
      },
      {
        puntos: [
          [338, 211],
          [357, 204],
          [380, 211],
        ],
        radio: 11,
      },
      {
        puntos: [
          [411, 212],
          [413, 219],
          [440, 227],
          [466, 238],
          [489, 255],
        ],
        radio: 11,
      },
    ],
  },
  boca: {
    puntos: [
      [302, 428],
      [330, 424],
      [365, 424],
      [395, 428],
      [422, 435],
    ],
    radio: 16,
  },
  estados: {
    alterado: {
      debajo: parpados(2),
      cejas: [
        { giro: 48, escala: 1.2, dx: 4, dy: 26, brillo: 0.75 },
        { giro: 0, escala: 1.25, dx: 0, dy: 26, brillo: 0.75 },
        { giro: -48, escala: 1.15, dx: -8, dy: 22, brillo: 0.75 },
      ],
      encima: trazo('M298,442 Q324,416 358,416 Q396,417 424,444', 6),
    },
    enfadado: {
      debajo: sofoco(CARA, { opacidad: 0.5, ojos: OJOS }) + parpados(5, '#b8642c'),
      cejas: [
        { giro: 52, escala: 1.5, dx: 4, dy: 28, brillo: 0.5 },
        { giro: 0, escala: 1.6, dx: 0, dy: 28, brillo: 0.5 },
        { giro: -52, escala: 1.4, dx: -10, dy: 24, brillo: 0.5 },
      ],
      encima: bocaGritando({ x: 360, y: 432, ancho: 1.25, alto: 1.1 }),
    },
  },
};
