import { bocaGritando, parpado, trazo } from '../comic-caras.mjs';

const ESCAMAS = '#c8641e';

const parpados = (caida, color = ESCAMAS) =>
  parpado({
    id: 'izq',
    ojo: [322, 288, 16, 14],
    desde: [307, 278 + caida],
    hasta: [337, 285 + caida],
    color,
  }) +
  parpado({
    id: 'der',
    ojo: [404, 290, 21, 15],
    desde: [384, 286 + caida],
    hasta: [424, 278 + caida],
    color,
  });

const entrecejo = trazo('M355,255 Q360,264 356,274', 3.5) + trazo('M372,254 Q367,264 373,274', 3.5);

/** El pez es pequeño dentro de la escafandra: los gestos van más exagerados que en los demás. */
export default {
  imagen: 'ref/personajes/buzo.jpeg',
  poses: { contento: 'ref/personajes/buzo_contento.jpeg' },
  tonos: 14,
  cejas: {
    trazos: [
      {
        puntos: [
          [317, 257],
          [327, 251],
          [341, 253],
        ],
        radio: 9,
      },
      {
        puntos: [
          [386, 256],
          [400, 249],
          [414, 251],
          [425, 259],
        ],
        radio: 9,
      },
    ],
  },
  boca: {
    puntos: [
      [322, 327],
      [340, 317],
      [358, 315],
      [378, 323],
      [397, 336],
    ],
    radio: 15,
  },
  piel: { x: 305, y: 200, ancho: 165, alto: 190, matiz: 0.57 },
  estados: {
    alterado: {
      debajo: parpados(4),
      cejas: [
        { giro: 38, escala: 1.55, dx: 4, dy: 13, brillo: 0.6 },
        { giro: -38, escala: 1.5, dx: -5, dy: 12, brillo: 0.6 },
      ],
      encima: entrecejo + trazo('M318,340 Q336,313 360,313 Q386,314 402,342', 7),
    },
    enfadado: {
      debajo: parpados(5, '#b5451c'),
      rojez: 1,
      cejas: [
        { giro: 42, escala: 2, dx: 5, dy: 13, brillo: 0.4 },
        { giro: -42, escala: 1.9, dx: -7, dy: 12, brillo: 0.4 },
      ],
      encima: entrecejo + bocaGritando({ x: 360, y: 334, ancho: 1.05, alto: 0.95 }),
    },
  },
};
