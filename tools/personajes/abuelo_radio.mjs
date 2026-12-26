import { bocaGritando, parpado, trazo } from '../comic-caras.mjs';

const PIEL = '#cf8f66';

const parpados = (caida) =>
  parpado({
    id: 'izq',
    ojo: [325, 314, 21, 15],
    desde: [305, 306 + caida],
    hasta: [345, 313 + caida],
    color: PIEL,
  }) +
  parpado({
    id: 'der',
    ojo: [425, 314, 25, 15],
    desde: [401, 313 + caida],
    hasta: [449, 307 + caida],
    color: PIEL,
  });

const entrecejo = trazo('M353,268 Q359,282 353,297', 4) + trazo('M371,267 Q365,282 372,297', 4);

export default {
  imagen: 'ref/personajes/abuelo_radio.jpeg',
  poses: { contento: 'ref/personajes/abuelo_radio_contento.jpeg' },
  tonos: 13,
  cejas: {
    trazos: [
      {
        puntos: [
          [277, 283],
          [282, 268],
          [300, 267],
          [320, 275],
          [340, 287],
        ],
        radio: 12,
      },
      {
        puntos: [
          [384, 286],
          [402, 277],
          [424, 266],
          [444, 262],
          [460, 270],
          [474, 284],
        ],
        radio: 13,
      },
    ],
    oscurecer: 0.72,
  },
  boca: {
    puntos: [
      [327, 446],
      [339, 432],
      [365, 429],
      [398, 429],
      [417, 434],
      [429, 447],
    ],
    radio: 7,
  },
  // La oreja y la calva entran; la radio, que también es marrón, se queda fuera por la izquierda.
  piel: { x: 300, y: 150, ancho: 298, alto: 320, matiz: 0.62 },
  estados: {
    alterado: {
      debajo: parpados(2),
      cejas: [
        { giro: 12, escala: 1.15, dx: 4, dy: 10, brillo: 0.6 },
        { giro: -12, escala: 1.15, dx: -5, dy: 10, brillo: 0.6 },
      ],
      encima: entrecejo + trazo('M322,455 Q340,431 376,430 Q414,431 432,456', 6),
    },
    enfadado: {
      debajo: parpados(3),
      rojez: 0.9,
      cejas: [
        { giro: 16, escala: 1.4, dx: 5, dy: 12, brillo: 0.45 },
        { giro: -16, escala: 1.35, dx: -7, dy: 12, brillo: 0.45 },
      ],
      encima: entrecejo + bocaGritando({ x: 377, y: 444, ancho: 1.1, alto: 0.95 }),
    },
  },
};
