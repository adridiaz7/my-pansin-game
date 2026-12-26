import { bocaGritando, parpado, trazo } from '../comic-caras.mjs';

const PARPADO = '#a3973a';

const parpados = (caida, color = PARPADO) =>
  parpado({
    id: 'izq',
    ojo: [304, 280, 24, 19],
    desde: [280, 270 + caida],
    hasta: [330, 283 + caida],
    color,
  }) +
  parpado({
    id: 'der',
    ojo: [460, 281, 40, 22],
    desde: [417, 287 + caida],
    hasta: [503, 270 + caida],
    color,
  });

const entrecejo = trazo('M366,238 Q373,252 368,268', 4) + trazo('M388,237 Q382,252 389,268', 4);

/** La piel verde no se enrojece sola: el sofoco va pintado encima, con la forma de la cara. */
const sofoco =
  '<path d="M296,226 Q330,204 366,226 Q400,190 436,222 Q480,196 506,236 Q528,300 532,350 Q520,420 470,452 Q380,486 306,446 Q250,400 250,360 Q270,320 280,290 Q282,250 296,226 Z" fill="#c8371f" opacity="0.42"/>';

export default {
  imagen: 'ref/personajes/rana.jpeg',
  poses: { contento: 'ref/personajes/rana_contenta.jpeg' },
  tonos: 13,
  aire: 14,
  cejas: {
    trazos: [
      {
        puntos: [
          [294, 227],
          [312, 219],
          [330, 226],
          [346, 245],
        ],
        radio: 9,
      },
      {
        puntos: [
          [401, 247],
          [420, 232],
          [445, 221],
          [470, 218],
          [492, 229],
        ],
        radio: 9,
      },
    ],
  },
  estados: {
    alterado: {
      debajo: parpados(2),
      cejas: [
        { giro: 10, escala: 1.35, dx: 4, dy: 10, brillo: 0.7 },
        { giro: -10, escala: 1.25, dx: -8, dy: 10, brillo: 0.7 },
      ],
      encima: entrecejo,
    },
    enfadado: {
      debajo: sofoco + parpados(3, '#b8642c'),
      cejas: [
        { giro: 16, escala: 1.65, dx: 6, dy: 12, brillo: 0.55 },
        { giro: -16, escala: 1.45, dx: -12, dy: 13, brillo: 0.55 },
      ],
      encima: entrecejo + bocaGritando({ x: 375, y: 382, ancho: 2, alto: 1.35 }),
    },
  },
};
