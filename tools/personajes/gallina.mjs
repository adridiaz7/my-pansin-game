import { parpado, trazo } from '../comic-caras.mjs';

const PARPADO = '#d9a582';

const parpados = (caida, color = PARPADO) =>
  parpado({
    id: 'izq',
    ojo: [326, 285, 24, 20],
    desde: [303, 277 + caida],
    hasta: [344, 290 + caida],
    color,
  }) +
  parpado({
    id: 'der',
    ojo: [425, 287, 32, 20],
    desde: [392, 292 + caida],
    hasta: [460, 276 + caida],
    color,
  });

const PICO = 'M320,352 Q362,328 404,352 L388,392 Q362,408 338,391 Z';
/** Cacareando: el pico de abajo se separa y tapa parte de las barbas. */
const picoAbierto = `
  <path d="${PICO}" fill="#3a120c"/>
  <ellipse cx="362" cy="384" rx="17" ry="9" fill="#c25a48"/>
  <path d="M334,382 Q362,398 392,382 Q386,414 362,417 Q340,413 334,382 Z" fill="#d9891f"/>
  ${trazo('M334,382 Q362,398 392,382 Q386,414 362,417 Q340,413 334,382 Z', 4.5)}
  ${trazo('M320,352 L336,386 M404,352 L390,386', 4.5)}`;

/** El sofoco va pintado encima y sigue el borde de la cara, para no cortar el cuello en recto. */
const sofoco =
  '<path d="M306,226 Q330,196 362,226 Q400,186 450,206 Q486,250 494,300 Q520,330 526,352 Q470,384 420,380 Q360,372 300,362 Q276,340 286,318 Q302,290 300,262 Z" fill="#d8452a" opacity="0.4"/>';

export default {
  imagen: 'ref/personajes/gallina.jpeg',
  poses: { contento: 'ref/personajes/gallina_contenta.jpeg' },
  tonos: 15,
  cejas: {
    trazos: [
      {
        puntos: [
          [304, 234],
          [316, 226],
          [330, 233],
          [340, 246],
        ],
        radio: 8,
      },
      {
        puntos: [
          [384, 243],
          [400, 227],
          [420, 218],
          [438, 221],
          [454, 239],
        ],
        radio: 8,
      },
    ],
  },
  estados: {
    alterado: {
      debajo: parpados(0),
      cejas: [
        { giro: 12, escala: 1.35, dx: 4, dy: 10, brillo: 0.6 },
        { giro: -20, escala: 1.25, dx: -8, dy: 12, brillo: 0.6 },
      ],
    },
    enfadado: {
      debajo: sofoco + parpados(1, '#d98a68'),
      cejas: [
        { giro: 18, escala: 1.7, dx: 4, dy: 12, brillo: 0.45 },
        { giro: -28, escala: 1.5, dx: -10, dy: 14, brillo: 0.45 },
      ],
      encima: picoAbierto,
    },
  },
};
