import { trazo } from '../comic-caras.mjs';

const PARPADO = '#dd9c70';

/** Párpados caídos tras las gafas; `caida` los cierra más. */
const parpados = (caida) => `
  <defs>
    <clipPath id="izq"><circle cx="262" cy="391" r="46"/></clipPath>
    <clipPath id="der"><circle cx="408" cy="392" r="47"/></clipPath>
  </defs>
  <g clip-path="url(#izq)">
    <path d="M250,355 L318,355 L318,${390 + caida} L258,${372 + caida} Z" fill="${PARPADO}"/>
    ${trazo(`M257,${373 + caida} Q285,${377 + caida} 312,${389 + caida}`, 5)}
  </g>
  <g clip-path="url(#der)">
    <path d="M364,355 L440,355 L438,${372 + caida} L372,${392 + caida} Z" fill="${PARPADO}"/>
    ${trazo(`M374,${391 + caida} Q404,${376 + caida} 438,${374 + caida}`, 5)}
  </g>`;

const entrecejo = trazo('M326,322 Q331,334 327,347', 3) + trazo('M345,320 Q341,334 346,346', 3);

const bocaAbajo =
  trazo('M302,500 Q322,482 346,482 Q372,482 392,499', 4.5) +
  trazo('M298,494 Q299,501 304,505', 3) +
  trazo('M396,493 Q396,500 390,505', 3) +
  trazo('M322,511 Q346,503 370,511', 3, 0.45);

const GRITO =
  'M297,492 Q318,478 345,483 Q374,477 396,490 Q404,521 374,534 Q346,541 317,534 Q290,521 297,492 Z';
const bocaGritando = `
  <defs><clipPath id="boca"><path d="${GRITO}"/></clipPath></defs>
  <path d="${GRITO}" fill="#3a120c"/>
  <g clip-path="url(#boca)">
    <path d="M300,482 L396,480 L392,499 Q346,506 302,500 Z" fill="#f3e4c8"/>
    <path d="M302,500 Q346,506 392,499" stroke="#b79c7c" stroke-width="3" fill="none"/>
    <ellipse cx="347" cy="537" rx="34" ry="15" fill="#c25a48"/>
  </g>
  ${trazo(GRITO, 4.5)}`;

/** Las gafas no se tocan al borrar las cejas. */
const gafas = [
  { x: 262, y: 391, radio: 58 },
  { x: 408, y: 392, radio: 58 },
];

export default {
  imagen: 'ref/personajes/abuela_relajada.jpeg',
  tonos: 13,
  proteger: gafas,
  cejas: {
    trazos: [
      {
        puntos: [
          [250, 334],
          [262, 322],
          [282, 315],
          [299, 322],
        ],
        radio: 12,
      },
      {
        puntos: [
          [371, 322],
          [390, 315],
          [414, 317],
          [436, 330],
          [449, 346],
        ],
        radio: 13,
      },
    ],
    proteger: gafas,
    oscurecer: 0.5,
  },
  boca: {
    puntos: [
      [292, 474],
      [310, 485],
      [342, 492],
      [372, 489],
      [399, 476],
      [404, 482],
    ],
    radio: 7,
  },
  piel: { x: 215, y: 235, ancho: 360, alto: 355 },
  estados: {
    alterado: {
      debajo: parpados(0),
      cejas: [
        { giro: 46, escala: 1.15, dx: 2, dy: 8, brillo: 0.68 },
        { giro: -32, escala: 1.12, dx: -3, dy: 6, brillo: 0.68 },
      ],
      encima: entrecejo + bocaAbajo,
    },
    enfadado: {
      debajo: parpados(7),
      rojez: 0.9,
      cejas: [
        { giro: 58, escala: 1.42, dx: 4, dy: 10, brillo: 0.5 },
        { giro: -42, escala: 1.3, dx: -6, dy: 8, brillo: 0.5 },
      ],
      encima: entrecejo + bocaGritando,
    },
  },
};
