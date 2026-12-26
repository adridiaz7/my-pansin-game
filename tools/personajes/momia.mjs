import { bocaGritando, parpado, trazo } from '../comic-caras.mjs';

const PIEL = '#c98a5c';

const parpados = (caida) =>
  parpado({
    id: 'izq',
    ojo: [315, 272, 23, 16],
    desde: [292, 261 + caida],
    hasta: [338, 270 + caida],
    color: PIEL,
  }) +
  parpado({
    id: 'der',
    ojo: [420, 276, 29, 17],
    desde: [392, 270 + caida],
    hasta: [448, 262 + caida],
    color: PIEL,
  });

const entrecejo = trazo('M349,222 Q355,234 349,247', 3.5) + trazo('M368,221 Q363,234 369,247', 3.5);

export default {
  imagen: 'ref/personajes/momia.jpeg',
  poses: { contento: 'ref/personajes/momia_contenta.jpeg' },
  tonos: 13,
  cejas: {
    trazos: [
      {
        puntos: [
          [283, 236],
          [298, 226],
          [315, 222],
          [331, 220],
        ],
        radio: 12,
      },
      {
        puntos: [
          [384, 219],
          [400, 220],
          [422, 224],
          [443, 232],
          [462, 247],
        ],
        radio: 12,
      },
    ],
  },
  boca: {
    puntos: [
      [314, 386],
      [327, 381],
      [371, 382],
      [390, 385],
      [407, 395],
    ],
    radio: 6,
  },
  // El matiz deja fuera las vendas, que son crema.
  piel: { x: 270, y: 200, ancho: 230, alto: 215, matiz: 0.56 },
  estados: {
    alterado: {
      debajo: parpados(2),
      cejas: [
        { giro: 38, escala: 1.15, dx: 4, dy: 12, brillo: 0.75 },
        { giro: -40, escala: 1.1, dx: -6, dy: 11, brillo: 0.75 },
      ],
      encima: entrecejo + trazo('M312,399 Q334,380 360,380 Q390,381 410,401', 5.5),
    },
    enfadado: {
      debajo: parpados(4),
      rojez: 0.95,
      cejas: [
        { giro: 44, escala: 1.4, dx: 4, dy: 13, brillo: 0.5 },
        { giro: -46, escala: 1.3, dx: -8, dy: 12, brillo: 0.5 },
      ],
      encima: entrecejo + bocaGritando({ x: 360, y: 391, ancho: 1.05, alto: 0.78 }),
    },
  },
};
