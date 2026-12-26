import { bocaGritando, parpado, trazo } from '../comic-caras.mjs';

const PIEL = '#c98660';

const parpados = (caida) =>
  parpado({
    id: 'izq',
    ojo: [312, 258, 23, 13],
    desde: [288, 247 + caida],
    hasta: [336, 257 + caida],
    color: PIEL,
  }) +
  parpado({
    id: 'der',
    ojo: [421, 258, 31, 16],
    desde: [390, 259 + caida],
    hasta: [454, 248 + caida],
    color: PIEL,
  });

/** De serie ya tiene la boca hacia abajo: al alterarse, aprieta los dientes. */
const DIENTES = 'M306,391 Q328,369 361,369 Q394,369 415,392 Q388,399 361,398 Q332,399 306,391 Z';
const dientesApretados = `
  <path d="${DIENTES}" fill="#f3e4c8"/>
  ${trazo('M308,388 Q360,382 413,389', 3)}
  ${[326, 343, 361, 379, 396].map((x) => trazo(`M${x},374 V396`, 3)).join('')}
  ${trazo(DIENTES, 5)}`;

export default {
  imagen: 'ref/personajes/luchador.jpeg',
  poses: { contento: 'ref/personajes/luchador_contento.jpeg' },
  tonos: 15,
  cejas: {
    trazos: [
      {
        puntos: [
          [274, 226],
          [287, 213],
          [307, 206],
          [328, 201],
        ],
        radio: 13,
      },
      {
        puntos: [
          [386, 200],
          [402, 206],
          [430, 211],
          [455, 221],
          [468, 234],
        ],
        radio: 13,
      },
    ],
  },
  boca: {
    puntos: [
      [302, 384],
      [312, 374],
      [330, 370],
      [370, 371],
      [400, 379],
      [416, 390],
    ],
    radio: 14,
  },
  piel: { x: 225, y: 110, ancho: 370, alto: 365, matiz: 0.55 },
  estados: {
    alterado: {
      debajo: parpados(0),
      cejas: [
        { giro: 48, escala: 1.05, dx: 6, dy: 11, brillo: 0.6 },
        { giro: -44, escala: 1.05, dx: -8, dy: 9, brillo: 0.6 },
      ],
      encima: dientesApretados,
    },
    enfadado: {
      debajo: parpados(4),
      rojez: 0.9,
      cejas: [
        { giro: 56, escala: 1.25, dx: 8, dy: 11, brillo: 0.42 },
        { giro: -52, escala: 1.2, dx: -10, dy: 9, brillo: 0.42 },
      ],
      encima: bocaGritando({ x: 361, y: 393, ancho: 1.08, alto: 0.95 }),
    },
  },
};
