import { bocaGritando, parpado, trazo } from '../comic-caras.mjs';

const PARPADO = '#c98442';

const parpados = (caida) =>
  parpado({
    id: 'izq',
    ojo: [309, 320, 26, 18],
    desde: [282, 311 + caida],
    hasta: [337, 325 + caida],
    color: PARPADO,
  }) +
  parpado({
    id: 'der',
    ojo: [448, 322, 34, 20],
    desde: [413, 326 + caida],
    hasta: [483, 311 + caida],
    color: PARPADO,
  });

const entrecejo = trazo('M362,262 Q368,278 363,294', 4) + trazo('M382,261 Q377,278 383,294', 4);

/** Los dientes no los pierde ni gritando. */
const paletas = `
  <path d="M338,440 L357,440 L356,468 Q347,472 340,467 Z" fill="#f3e4c8"/>
  <path d="M359,440 L378,440 L375,467 Q367,472 359,468 Z" fill="#f3e4c8"/>
  ${trazo('M338,440 L340,467 Q347,472 356,468 L358,440 M359,468 Q367,472 375,467 L378,440', 3.5)}`;

export default {
  imagen: 'ref/personajes/hamster.jpeg',
  poses: { contento: 'ref/personajes/hamster_contento.jpeg' },
  tonos: 13,
  cejas: {
    trazos: [
      {
        puntos: [
          [284, 269],
          [300, 260],
          [320, 254],
          [341, 252],
        ],
        radio: 13,
      },
      {
        puntos: [
          [406, 252],
          [425, 254],
          [450, 258],
          [475, 267],
          [494, 279],
        ],
        radio: 13,
      },
    ],
  },
  piel: { x: 190, y: 235, ancho: 430, alto: 300 },
  estados: {
    alterado: {
      debajo: parpados(0),
      cejas: [
        { giro: 38, escala: 1.15, dx: 8, dy: 12, brillo: 0.75 },
        { giro: -38, escala: 1.1, dx: -14, dy: 14, brillo: 0.75 },
      ],
      encima: entrecejo,
    },
    enfadado: {
      debajo: parpados(6),
      rojez: 0.8,
      cejas: [
        { giro: 46, escala: 1.35, dx: 10, dy: 14, brillo: 0.6 },
        { giro: -46, escala: 1.25, dx: -18, dy: 16, brillo: 0.6 },
      ],
      encima: entrecejo + bocaGritando({ x: 362, y: 464, ancho: 1.3, alto: 1.25 }) + paletas,
    },
  },
};
