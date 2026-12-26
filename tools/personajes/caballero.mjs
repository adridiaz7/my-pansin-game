import { bocaGritando, parpado, trazo } from '../comic-caras.mjs';

const PIEL = '#c27a4c';

const parpados = (caida) =>
  parpado({
    id: 'izq',
    ojo: [353, 259, 17, 13],
    desde: [337, 250 + caida],
    hasta: [370, 257 + caida],
    color: PIEL,
  }) +
  parpado({
    id: 'der',
    ojo: [427, 260, 23, 13],
    desde: [404, 259 + caida],
    hasta: [449, 250 + caida],
    color: PIEL,
  });

const entrecejo = trazo('M374,212 Q379,224 375,238', 3.5) + trazo('M389,211 Q385,224 390,238', 3.5);

export default {
  imagen: 'ref/personajes/caballero.jpeg',
  poses: { contento: 'ref/personajes/caballero_contento.jpeg' },
  aire: 8,
  tonos: 14,
  cejas: {
    trazos: [
      {
        puntos: [
          [328, 231],
          [341, 220],
          [363, 218],
        ],
        radio: 11,
      },
      {
        puntos: [
          [398, 216],
          [415, 218],
          [433, 222],
          [448, 231],
          [461, 246],
        ],
        radio: 11,
      },
    ],
  },
  // El bigote tapa la boca: solo se le ve al gritar, por debajo. El matiz lo deja sin enrojecer.
  piel: { x: 320, y: 195, ancho: 200, alto: 235, matiz: 0.52 },
  estados: {
    alterado: {
      debajo: parpados(3),
      cejas: [
        { giro: 42, escala: 1.25, dx: 2, dy: 13, brillo: 0.6 },
        { giro: -44, escala: 1.15, dx: -7, dy: 12, brillo: 0.6 },
      ],
      encima: entrecejo,
    },
    enfadado: {
      debajo: parpados(4),
      rojez: 0.95,
      cejas: [
        { giro: 46, escala: 1.55, dx: 2, dy: 14, brillo: 0.42 },
        { giro: -48, escala: 1.4, dx: -9, dy: 13, brillo: 0.42 },
      ],
      encima: entrecejo + bocaGritando({ x: 382, y: 394, ancho: 0.62, alto: 0.72 }),
    },
  },
};
