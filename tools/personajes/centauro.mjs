import { bocaGritando, parpado, trazo } from '../comic-caras.mjs';

const PELO = '#a5602c';

const parpados = (caida) =>
  parpado({
    id: 'izq',
    ojo: [294, 246, 11, 11],
    desde: [283, 237 + caida],
    hasta: [305, 243 + caida],
    color: PELO,
  }) +
  parpado({
    id: 'der',
    ojo: [404, 249, 24, 15],
    desde: [380, 246 + caida],
    hasta: [428, 238 + caida],
    color: PELO,
  });

const entrecejo = trazo('M334,200 Q340,213 334,227', 4) + trazo('M354,199 Q349,213 355,227', 4);

export default {
  imagen: 'ref/personajes/centauro.jpeg',
  poses: { contento: 'ref/personajes/centauro_contento.jpeg' },
  aire: 8,
  tonos: 13,
  cejas: {
    trazos: [
      {
        puntos: [
          [288, 200],
          [300, 193],
          [315, 194],
        ],
        radio: 8,
      },
      {
        puntos: [
          [370, 194],
          [393, 194],
          [415, 199],
          [432, 208],
          [444, 224],
        ],
        radio: 12,
      },
    ],
  },
  boca: {
    puntos: [
      [236, 437],
      [262, 447],
      [295, 448],
      [320, 436],
      [343, 414],
    ],
    radio: 5,
  },
  // El matiz deja fuera las rayas mostaza del pijama.
  piel: { x: 215, y: 110, ancho: 340, alto: 420, matiz: 0.52 },
  estados: {
    alterado: {
      debajo: parpados(1),
      cejas: [
        { giro: 40, escala: 1.25, dx: 5, dy: 8, brillo: 0.6 },
        { giro: -44, escala: 1.15, dx: -8, dy: 9, brillo: 0.6 },
      ],
      encima: entrecejo + trazo('M240,452 Q264,430 290,430 Q316,431 336,449', 6),
    },
    enfadado: {
      debajo: parpados(1),
      rojez: 1,
      cejas: [
        { giro: 44, escala: 1.5, dx: 6, dy: 8, brillo: 0.4 },
        { giro: -48, escala: 1.4, dx: -11, dy: 8, brillo: 0.4 },
      ],
      encima: entrecejo + bocaGritando({ x: 290, y: 437, ancho: 1, alto: 1.05 }),
    },
  },
};
