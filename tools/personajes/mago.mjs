import { bocaGritando, parpado, sofoco, trazo } from '../comic-caras.mjs';

const PELO = '#c29a68';

const parpados = (caida, color = PELO) =>
  parpado({
    id: 'izq',
    ojo: [336, 374, 17, 20],
    desde: [319, 361 + caida],
    hasta: [353, 370 + caida],
    color,
  }) +
  parpado({
    id: 'der',
    ojo: [454, 379, 28, 22],
    desde: [426, 372 + caida],
    hasta: [482, 361 + caida],
    color,
  });

const entrecejo = trazo('M372,322 Q378,336 373,350', 4) + trazo('M393,321 Q388,336 394,350', 4);

const OJOS = [
  [336, 374, 15, 18],
  [454, 379, 26, 20],
];

/** Un conejo no tiene piel a la vista: se le enrojece el pelo de la cara. */
const CARA =
  'M330,285 Q420,250 500,300 Q575,370 570,440 Q520,500 400,505 Q290,500 268,430 Q280,350 330,285 Z';

export default {
  imagen: 'ref/personajes/mago.jpeg',
  poses: { contento: 'ref/personajes/mago_contento.jpeg' },
  aire: 12,
  tonos: 13,
  cejas: {
    trazos: [
      {
        puntos: [
          [320, 318],
          [332, 311],
          [350, 314],
        ],
        radio: 9,
      },
      {
        puntos: [
          [430, 316],
          [445, 310],
          [462, 312],
          [478, 320],
          [492, 333],
        ],
        radio: 9,
      },
    ],
  },
  // La sonrisa es la curva de abajo de los mofletes.
  boca: {
    puntos: [
      [332, 479],
      [346, 475],
      [356, 466],
      [368, 477],
      [392, 485],
      [420, 477],
    ],
    radio: 7,
  },
  estados: {
    alterado: {
      debajo: parpados(3),
      cejas: [
        { giro: 42, escala: 1.6, dx: 4, dy: 22, brillo: 0.5 },
        { giro: -44, escala: 1.4, dx: -10, dy: 20, brillo: 0.5 },
      ],
      encima: entrecejo + trazo('M326,488 Q344,466 358,465 Q388,466 408,490', 6),
    },
    enfadado: {
      debajo: sofoco(CARA, { opacidad: 0.45, ojos: OJOS }) + parpados(5, '#b56a48'),
      cejas: [
        { giro: 46, escala: 2.1, dx: 5, dy: 24, brillo: 0.35 },
        { giro: -48, escala: 1.75, dx: -13, dy: 22, brillo: 0.35 },
      ],
      encima: entrecejo + bocaGritando({ x: 364, y: 480, ancho: 1.05, alto: 0.9 }),
    },
  },
};
