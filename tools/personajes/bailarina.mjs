import { bocaGritando, parpado, trazo } from '../comic-caras.mjs';

const PIEL = '#dc9a74';

const parpados = (caida) =>
  parpado({
    id: 'izq',
    ojo: [346, 238, 20, 13],
    desde: [325, 231 + caida],
    hasta: [364, 241 + caida],
    color: PIEL,
  }) +
  parpado({
    id: 'der',
    ojo: [424, 240, 25, 15],
    desde: [399, 242 + caida],
    hasta: [449, 231 + caida],
    color: PIEL,
  });

const entrecejo = trazo('M368,196 Q373,208 369,220', 3) + trazo('M384,195 Q380,208 385,220', 3);

/** De serie la boca, bajo el bigote, ya va hacia abajo: al alterarse aprieta los labios. */
export default {
  imagen: 'ref/personajes/bailarina.jpeg',
  poses: { contento: 'ref/personajes/bailarina_contenta.jpeg' },
  tonos: 13,
  aire: 14,
  cejas: {
    trazos: [
      {
        puntos: [
          [317, 210],
          [328, 197],
          [345, 190],
          [357, 193],
        ],
        radio: 12,
      },
      {
        puntos: [
          [392, 192],
          [410, 191],
          [435, 197],
          [455, 210],
          [463, 220],
        ],
        radio: 12,
      },
    ],
  },
  piel: { x: 298, y: 140, ancho: 260, alto: 180 },
  estados: {
    alterado: {
      debajo: parpados(1),
      cejas: [
        { giro: 48, escala: 1.1, dx: 5, dy: 10, brillo: 0.7 },
        { giro: -42, escala: 1.05, dx: -8, dy: 10, brillo: 0.7 },
      ],
      encima: entrecejo + trazo('M336,342 Q366,322 398,342', 5),
    },
    enfadado: {
      debajo: parpados(5),
      rojez: 0.9,
      cejas: [
        { giro: 58, escala: 1.3, dx: 7, dy: 11, brillo: 0.55 },
        { giro: -50, escala: 1.2, dx: -10, dy: 10, brillo: 0.55 },
      ],
      encima: entrecejo + bocaGritando({ x: 367, y: 346, ancho: 0.95, alto: 0.9 }),
    },
  },
};
