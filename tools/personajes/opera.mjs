import { bocaGritando, parpado, trazo } from '../comic-caras.mjs';

const PIEL = '#d08f68';

const parpados = (caida) =>
  parpado({
    id: 'izq',
    ojo: [333, 297, 17, 10],
    desde: [316, 290 + caida],
    hasta: [350, 296 + caida],
    color: PIEL,
  }) +
  parpado({
    id: 'der',
    ojo: [412, 299, 23, 11],
    desde: [390, 297 + caida],
    hasta: [435, 291 + caida],
    color: PIEL,
  });

const entrecejo = trazo('M362,255 Q367,266 362,279', 3) + trazo('M376,254 Q372,266 377,279', 3);

export default {
  imagen: 'ref/personajes/opera.jpeg',
  poses: { contento: 'ref/personajes/opera_contenta.jpeg' },
  aire: 16,
  tonos: 13,
  cejas: {
    trazos: [
      {
        puntos: [
          [315, 262],
          [330, 255],
          [350, 254],
        ],
        radio: 8,
      },
      {
        puntos: [
          [386, 255],
          [402, 253],
          [422, 257],
          [438, 264],
          [450, 276],
        ],
        radio: 8,
      },
    ],
  },
  boca: {
    puntos: [
      [333, 388],
      [350, 386],
      [380, 386],
      [402, 391],
    ],
    radio: 13,
  },
  piel: { x: 285, y: 205, ancho: 225, alto: 255, matiz: 0.6 },
  estados: {
    alterado: {
      debajo: parpados(2),
      cejas: [
        { giro: 38, escala: 1.3, dx: 3, dy: 9, brillo: 0.65 },
        { giro: -40, escala: 1.25, dx: -5, dy: 9, brillo: 0.65 },
      ],
      encima: entrecejo + trazo('M328,397 Q344,381 366,381 Q390,381 406,398', 5),
    },
    enfadado: {
      debajo: parpados(3),
      rojez: 0.9,
      cejas: [
        { giro: 44, escala: 1.65, dx: 3, dy: 10, brillo: 0.45 },
        { giro: -46, escala: 1.5, dx: -7, dy: 9, brillo: 0.45 },
      ],
      // Es cantante: grita más que nadie.
      encima: entrecejo + bocaGritando({ x: 366, y: 399, ancho: 0.9, alto: 1.2 }),
    },
  },
};
