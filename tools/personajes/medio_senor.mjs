import { bocaGritando, parpado, trazo } from '../comic-caras.mjs';

const PIEL = '#d08f64';

const parpados = (caida) =>
  parpado({
    id: 'izq',
    ojo: [324, 302, 20, 12],
    desde: [303, 293 + caida],
    hasta: [344, 299 + caida],
    color: PIEL,
  }) +
  parpado({
    id: 'der',
    ojo: [421, 302, 29, 13],
    desde: [393, 299 + caida],
    hasta: [450, 294 + caida],
    color: PIEL,
  });

const entrecejo = trazo('M352,246 Q358,259 353,273', 3.5) + trazo('M370,245 Q365,259 371,273', 3.5);

export default {
  imagen: 'ref/personajes/medio_senor.jpeg',
  poses: { contento: { imagen: 'ref/personajes/medio_senor_contento.jpeg', aire: 10 } },
  tonos: 13,
  cejas: {
    trazos: [
      {
        puntos: [
          [293, 256],
          [305, 245],
          [320, 241],
          [336, 243],
        ],
        radio: 12,
      },
      {
        puntos: [
          [383, 230],
          [402, 229],
          [386, 241],
          [408, 241],
          [430, 245],
          [448, 255],
          [461, 269],
        ],
        radio: 12,
      },
    ],
  },
  piel: { x: 285, y: 215, ancho: 260, alto: 290, matiz: 0.62 },
  estados: {
    alterado: {
      debajo: parpados(2),
      cejas: [
        { giro: 38, escala: 1.15, dx: 4, dy: 13, brillo: 0.8 },
        { giro: -40, escala: 1.1, dx: -6, dy: 12, brillo: 0.8 },
      ],
      encima: entrecejo + trazo('M334,440 Q350,428 366,428 Q386,428 402,441', 5),
    },
    enfadado: {
      debajo: parpados(3),
      rojez: 0.95,
      cejas: [
        { giro: 44, escala: 1.4, dx: 4, dy: 15, brillo: 0.55 },
        { giro: -46, escala: 1.3, dx: -8, dy: 13, brillo: 0.55 },
      ],
      encima: entrecejo + bocaGritando({ x: 366, y: 438, ancho: 0.85, alto: 0.85 }),
    },
  },
};
