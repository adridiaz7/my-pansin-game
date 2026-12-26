import { parpado, trazo } from '../comic-caras.mjs';

const PARPADO = '#dcc59c';

const parpados = (caida) =>
  parpado({
    id: 'izq',
    ojo: [337, 460, 31, 26],
    desde: [303, 444 + caida],
    hasta: [371, 464 + caida],
    color: PARPADO,
  }) +
  parpado({
    id: 'der',
    ojo: [458, 463, 38, 26],
    desde: [418, 467 + caida],
    hasta: [499, 446 + caida],
    color: PARPADO,
  });

const entrecejo = trazo('M380,388 Q386,404 381,420', 4) + trazo('M400,387 Q395,404 401,420', 4);

/** La loza no se enrojece sola: el sofoco va pintado encima, solo en la cara. */
const sofoco =
  '<path d="M276,352 Q400,322 590,362 L574,516 L300,516 Z" fill="#c8371f" opacity="0.38"/>';

const HUECO = 'M256,566 Q280,542 380,542 Q486,542 504,562 Q470,590 370,590 Q276,590 256,566 Z';
/** Su boca es la taza: al enfadarse enseña los dientes. */
const dientes = `
  <defs><clipPath id="taza"><path d="${HUECO}"/></clipPath></defs>
  <path d="${HUECO}" fill="#3a120c"/>
  <g clip-path="url(#taza)">
    <path d="M250,536 H510 V558 Q380,566 250,560 Z" fill="#f6ead0"/>
    ${[290, 325, 360, 395, 430, 465].map((x) => trazo(`M${x},538 V562`, 3)).join('')}
    ${trazo('M250,560 Q380,566 510,558', 3.5)}
  </g>
  ${trazo(HUECO, 4.5)}`;

export default {
  imagen: 'ref/personajes/vater.jpeg',
  poses: { contento: 'ref/personajes/vater_contento.jpeg' },
  tonos: 13,
  cejas: {
    trazos: [
      {
        puntos: [
          [294, 406],
          [306, 386],
          [326, 372],
          [352, 368],
        ],
        radio: 16,
      },
      {
        puntos: [
          [424, 368],
          [444, 366],
          [468, 373],
          [490, 388],
          [508, 407],
        ],
        radio: 16,
      },
    ],
  },
  estados: {
    alterado: {
      debajo: parpados(2),
      cejas: [
        { giro: 58, escala: 1.05, dx: 8, dy: 12, brillo: 0.8 },
        { giro: -52, escala: 1, dx: -12, dy: 12, brillo: 0.8 },
      ],
      encima: entrecejo,
    },
    enfadado: {
      debajo: sofoco + parpados(9),
      cejas: [
        { giro: 66, escala: 1.25, dx: 10, dy: 16, brillo: 0.7 },
        { giro: -60, escala: 1.15, dx: -16, dy: 16, brillo: 0.7 },
      ],
      encima: entrecejo + dientes,
    },
  },
};
