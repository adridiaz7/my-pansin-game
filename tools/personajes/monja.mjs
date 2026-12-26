import { bocaGritando, parpado, trazo } from '../comic-caras.mjs';

const PIEL = '#dc9c70';

const parpados = (caida) =>
  parpado({
    id: 'izq',
    ojo: [376, 256, 19, 12],
    desde: [357, 248 + caida],
    hasta: [396, 256 + caida],
    color: PIEL,
  }) +
  parpado({
    id: 'der',
    ojo: [460, 258, 22, 14],
    desde: [438, 258 + caida],
    hasta: [483, 249 + caida],
    color: PIEL,
  });

const entrecejo = trazo('M406,208 Q411,219 407,231', 3) + trazo('M423,207 Q419,219 424,231', 3);

const bocaAbajo =
  trazo('M374,345 Q392,330 414,330 Q438,330 456,344', 4.5) +
  trazo('M394,353 Q414,346 434,353', 3, 0.45);

export default {
  imagen: 'ref/personajes/monja.jpeg',
  poses: { contento: 'ref/personajes/monja_contenta.jpeg' },
  tonos: 13,
  cejas: {
    trazos: [
      {
        puntos: [
          [349, 233],
          [355, 219],
          [372, 209],
          [391, 212],
        ],
        radio: 10,
      },
      {
        puntos: [
          [436, 211],
          [450, 208],
          [467, 212],
          [482, 223],
          [492, 237],
        ],
        radio: 10,
      },
    ],
  },
  boca: {
    puntos: [
      [368, 323],
      [387, 335],
      [410, 341],
      [433, 340],
      [453, 333],
      [463, 328],
    ],
    radio: 7,
  },
  // La barbilla va aparte para no enrojecer el cordón de la cruz.
  piel: [
    { x: 325, y: 165, ancho: 200, alto: 208, matiz: 0.6 },
    { x: 376, y: 373, ancho: 120, alto: 32, matiz: 0.6 },
  ],
  estados: {
    alterado: {
      debajo: parpados(0),
      cejas: [
        { giro: 46, escala: 1.25, dx: 3, dy: 12, brillo: 0.6 },
        { giro: -44, escala: 1.2, dx: -4, dy: 10, brillo: 0.6 },
      ],
      encima: entrecejo + bocaAbajo,
    },
    enfadado: {
      debajo: parpados(4),
      rojez: 0.9,
      tonos: 15, // dos más, para que la cruz no pierda su mostaza
      cejas: [
        { giro: 56, escala: 1.6, dx: 4, dy: 13, brillo: 0.45 },
        { giro: -54, escala: 1.45, dx: -5, dy: 11, brillo: 0.45 },
      ],
      encima: entrecejo + bocaGritando({ x: 414, y: 351, ancho: 0.9, alto: 0.85 }),
    },
  },
};
