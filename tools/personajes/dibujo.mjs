/** Trazo de cera, gordo como los del dibujo. */
const cera = (d, color = '#4a2c20', grosor = 13) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${grosor}" stroke-linecap="round" stroke-linejoin="round"/>`;

/** Un niño no difumina: el sofoco son dos manchurrones rojos en los mofletes. */
const mofletes =
  '<ellipse cx="262" cy="478" rx="38" ry="30" fill="#d8583c"/><ellipse cx="568" cy="462" rx="36" ry="30" fill="#d8583c"/>';

export default {
  imagen: 'ref/personajes/dibujo.jpeg',
  poses: { contento: 'ref/personajes/dibujo_contento.jpeg' },
  tonos: 12,
  // Los ojos son del mismo gris que el fondo: si se buscaran huecos, se le verían a través.
  huecos: false,
  cejas: {
    trazos: [
      {
        puntos: [
          [288, 300],
          [318, 287],
          [346, 274],
        ],
        radio: 15,
      },
      {
        puntos: [
          [484, 282],
          [512, 291],
          [541, 302],
        ],
        radio: 15,
      },
    ],
  },
  boca: {
    puntos: [
      [330, 508],
      [345, 496],
      [372, 522],
      [420, 533],
      [470, 520],
      [503, 488],
      [500, 474],
      [520, 490],
    ],
    radio: 13,
  },
  estados: {
    alterado: {
      cejas: [
        { giro: 44, escala: 1.2, dx: 6, dy: 6, brillo: 0.9 },
        { giro: -42, escala: 1.2, dx: -8, dy: 14, brillo: 0.9 },
      ],
      encima: cera('M338,532 Q376,488 424,488 Q474,490 502,530'),
    },
    enfadado: {
      tonos: 15, // tres más, para que los ojos no pierdan su gris
      debajo: mofletes,
      cejas: [
        { giro: 52, escala: 1.5, dx: 10, dy: 10, brillo: 0.8 },
        { giro: -50, escala: 1.5, dx: -14, dy: 18, brillo: 0.8 },
      ],
      // Boca de rabieta: un óvalo con los dientes en zigzag.
      encima:
        '<path d="M334,512 Q340,480 424,478 Q508,480 512,512 Q506,552 424,554 Q340,552 334,512 Z" fill="#8e2a1c"/>' +
        cera(
          'M344,506 L368,530 L392,502 L416,530 L440,502 L464,530 L488,502 L502,518',
          '#f6ead0',
          9,
        ) +
        cera('M334,512 Q340,480 424,478 Q508,480 512,512 Q506,552 424,554 Q340,552 334,512 Z'),
    },
  },
};
