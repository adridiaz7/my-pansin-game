import { bocaGritando, parpado, trazo } from '../comic-caras.mjs';

const PIEL = '#dd9c74';

const parpados = (caida) =>
  parpado({
    id: 'izq',
    ojo: [337, 332, 23, 13],
    desde: [314, 321 + caida],
    hasta: [359, 328 + caida],
    color: PIEL,
  }) +
  parpado({
    id: 'der',
    ojo: [421, 332, 27, 14],
    desde: [395, 328 + caida],
    hasta: [447, 322 + caida],
    color: PIEL,
  });

const entrecejo = trazo('M366,288 Q371,299 367,311', 3) + trazo('M383,287 Q379,299 384,311', 3);

export default {
  imagen: 'ref/personajes/funcionaria.jpeg',
  poses: { contento: 'ref/personajes/funcionaria_contenta.jpeg' },
  aire: 16,
  tonos: 13,
  cejas: {
    trazos: [
      {
        puntos: [
          [314, 294],
          [330, 284],
          [351, 281],
        ],
        radio: 10,
      },
      {
        puntos: [
          [394, 281],
          [415, 283],
          [436, 289],
          [453, 299],
        ],
        radio: 10,
      },
    ],
  },
  boca: {
    puntos: [
      [338, 422],
      [350, 420],
      [365, 420],
      [388, 421],
      [412, 427],
    ],
    radio: 13,
  },
  piel: { x: 290, y: 200, ancho: 215, alto: 285, matiz: 0.6 },
  estados: {
    alterado: {
      debajo: parpados(3),
      cejas: [
        { giro: 40, escala: 1.25, dx: 3, dy: 13, brillo: 0.7 },
        { giro: -40, escala: 1.2, dx: -5, dy: 12, brillo: 0.7 },
      ],
      encima: entrecejo + trazo('M338,430 Q354,414 374,414 Q398,414 414,431', 5),
    },
    enfadado: {
      debajo: parpados(4),
      rojez: 0.9,
      cejas: [
        { giro: 46, escala: 1.6, dx: 3, dy: 14, brillo: 0.5 },
        { giro: -46, escala: 1.45, dx: -7, dy: 13, brillo: 0.5 },
      ],
      encima: entrecejo + bocaGritando({ x: 374, y: 430, ancho: 0.95, alto: 0.95 }),
    },
  },
};
