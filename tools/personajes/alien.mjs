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

/** Solo los mofletes y la nariz: el rojo en toda la cara, sobre piel verde, parecía un parche naranja. */
const MOFLETES =
  'M236,372 Q246,340 280,344 Q312,350 306,384 Q292,414 260,408 Q236,400 236,372 Z ' +
  'M428,384 Q432,350 466,346 Q498,352 496,386 Q484,416 454,412 Q430,408 428,384 Z ' +
  'M336,350 Q360,330 386,350 Q396,380 360,384 Q328,380 336,350 Z';

export default {
  imagen: 'ref/personajes/alien.jpeg',
  poses: { contento: 'ref/personajes/alien_contenta.jpeg' },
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
      debajo: sofoco(MOFLETES, { opacidad: 0.6, ojos: OJOS }) + parpados(5, '#7d8c30'),
      cejas: [
        { giro: 52, escala: 1.5, dx: 4, dy: 28, brillo: 0.5 },
        { giro: 0, escala: 1.6, dx: 0, dy: 28, brillo: 0.5 },
        { giro: -52, escala: 1.4, dx: -10, dy: 24, brillo: 0.5 },
      ],
      encima: bocaGritando({ x: 360, y: 432, ancho: 1.25, alto: 1.1 }),
    },
  },
};
